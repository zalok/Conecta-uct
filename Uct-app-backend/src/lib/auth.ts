import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { apiError, withApiErrors, type DiagnosticStage } from './api-errors';
import { academicStore, backendConfig, type Account } from './academic-store';
import { PortalClient, PortalError, type PortalCredentials } from './portal';

const cookieName = 'uct-session';
const sessionSeconds = 7 * 24 * 60 * 60;
const attempts = new Map<string, { count: number; until: number }>();
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function sessionToken(request: Request): string | null {
  return request.headers.get('cookie')?.match(/(?:^|;)\s*uct-session=([A-Za-z0-9_-]{43})(?=;|$)/)?.[1] ?? null;
}
async function loginInput(request: Request): Promise<PortalCredentials & { refresh: boolean }> {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') throw new TypeError();
  const reader = request.body?.getReader();
  if (!reader) throw new TypeError();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16_384) { await reader.cancel(); throw new TypeError(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!data || typeof data !== 'object' || Array.isArray(data)
    || Object.keys(data).some(key => !['email', 'password', 'recaptchaToken', 'refresh'].includes(key))) throw new TypeError();
  const { email, password, recaptchaToken, refresh = false } = data;
  if (typeof email !== 'string' || !/^[^\s@]{1,100}@(alu\.)?uct\.cl$/i.test(email)
    || typeof password !== 'string' || password.length < 1 || password.length > 1024
    || (recaptchaToken !== undefined && (typeof recaptchaToken !== 'string' || recaptchaToken.length < 1 || recaptchaToken.length > 8192))
    || typeof refresh !== 'boolean') throw new TypeError();
  return { email: email.toLowerCase(), password, recaptchaToken, refresh };
}
function allowLogin(email: string): boolean {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const key = hash(email);
  const record = attempts.get(key);
  // ponytail: per-process guard; use a shared limiter before multi-instance deployment.
  if (!record) {
    if (attempts.size >= 1000) return false;
    attempts.set(key, { count: 1, until: now + 60_000 });
    return true;
  }
  return ++record.count <= 6;
}
function result(account: Account) {
  return { user: { id: account.id, email: account.email, rut: account.snapshot.student?.rut ?? account.portal_subject,
    ...(account.snapshot.student ? { fullName: account.snapshot.student.fullName } : {}),
  }, academics: account.snapshot, syncedAt: account.synced_at };
}
export const handleAuth = withApiErrors('/api/auth/*', async (request) => {
  const path = new URL(request.url).pathname;
  const routes: Record<string, string> = {
    '/api/auth/login': 'POST', '/api/auth/session': 'GET', '/api/auth/logout': 'POST',
  };
  const method = routes[path];
  if (!method) return apiError(404, request, '/api/auth/*');
  if (request.method !== method) return apiError(405, request, '/api/auth/*', method);
  const config = backendConfig();
  if (!config) return apiError(503, request, '/api/auth/*', undefined, 'configuration');
  if (method === 'POST' && request.headers.get('origin') !== config.origin) return apiError(400, request, '/api/auth/*');
  const store = academicStore(config);
  const token = sessionToken(request);
  const finish = (response: Response, cookie?: { token: string; maxAge: number }) => {
    const output = new NextResponse(response.body, { status: response.status, headers: response.headers });
    output.headers.set('Cache-Control', 'no-store');
    output.headers.set('X-Content-Type-Options', 'nosniff');
    output.headers.set('Referrer-Policy', 'no-referrer');
    if (cookie) output.cookies.set(cookieName, cookie.token, {
      httpOnly: true, secure: config.origin.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: cookie.maxAge,
    });
    // Read headers directly: constructing another Request can lock/consume a POST body in Node.
    for (const cookie of request.headers.get('cookie')?.split(';') ?? []) {
      const name = cookie.trim().split('=', 1)[0];
      if (/^uct-auth(?:[.-][A-Za-z0-9_-]+)?$/.test(name)) {
        output.cookies.set(name, '', { httpOnly: true, secure: config.origin.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: 0 });
      }
    }
    return output;
  };
  let stage: DiagnosticStage = 'portal_auth';
  try {
    if (path === '/api/auth/logout') {
      stage = 'session_revoke';
      if (token) await store.revoke(hash(token));
      return finish(new Response(null, { status: 204 }), { token: '', maxAge: 0 });
    }
    if (path === '/api/auth/session') {
      stage = 'session_read';
      const account = token ? await store.session(hash(token)) : null;
      return account ? finish(Response.json(result(account))) : finish(apiError(401, request, '/api/auth/*'), { token: '', maxAge: 0 });
    }
    let input: Awaited<ReturnType<typeof loginInput>>;
    try { input = await loginInput(request); } catch { return finish(apiError(400, request, '/api/auth/*')); }
    if (!allowLogin(input.email)) return finish(apiError(429, request, '/api/auth/*'));
    const portal = new PortalClient();
    // Revalidate credentials on every login, including when academic data is cached.
    const subject = await portal.authenticate(input);
    stage = 'cache_lookup';
    let account = await store.account(subject);
    if (!account || input.refresh || account.snapshot.schemaVersion !== 1 || !account.snapshot.student
      || !/^\d{6,9}-[\dK]$/.test(account.snapshot.student.rut)
      || account.snapshot.programs.some(program => !program.schedule || !Array.isArray(program.grades))) {
      stage = 'academic_sync';
      const snapshot = await portal.snapshot(subject);
      stage = 'cache_write';
      account = await store.save(subject, input.email, snapshot, account);
    }
    const nextToken = randomBytes(32).toString('base64url');
    stage = 'session_write';
    await store.createSession(account.id, hash(nextToken), new Date(Date.now() + sessionSeconds * 1000).toISOString());
    stage = 'session_revoke';
    if (token) await store.revoke(hash(token));
    return finish(Response.json(result(account)), { token: nextToken, maxAge: sessionSeconds });
  } catch (error) {
    return finish(apiError(error instanceof PortalError ? error.status : 503, request, '/api/auth/*', undefined,
      error instanceof PortalError && error.stage ? error.stage : stage,
      error instanceof PortalError ? error.upstreamStatus : undefined));
  }
});
