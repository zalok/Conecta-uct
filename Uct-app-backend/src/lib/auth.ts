import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { apiError, withApiErrors } from './api-errors';

const domains = new Set(['alu.uct.cl', 'uct.cl']);
const cookieName = 'uct-auth';
type Config = { origin: string; supabaseUrl: string; key: string };

export function authConfig(env: Record<string, string | undefined> = process.env): Config | null {
  try {
    const origin = new URL(env.AUTH_ORIGIN ?? '');
    const supabase = new URL(env.SUPABASE_URL ?? '');
    const key = env.SUPABASE_PUBLISHABLE_KEY?.trim();
    for (const url of [origin, supabase]) {
      if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    }
    return key ? { origin: origin.origin, supabaseUrl: supabase.origin, key } : null;
  } catch {
    return null;
  }
}

// Call only with a user obtained from Supabase Auth's verified getUser(),
// never with getSession(), user_metadata, a decoded JWT or request input.
export function institutionalUser(user: User | null): boolean {
  if (!user?.email || !user.email_confirmed_at || user.app_metadata.provider !== 'google') return false;
  const email = user.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || !domains.has(email.split('@')[1])) return false;
  return !!user.identities?.some((identity) => {
    const data = identity.identity_data;
    return identity.provider === 'google' && typeof data?.email === 'string' && data.email.toLowerCase() === email
      && data.email_verified === true
      && typeof data.custom_claims?.hd === 'string'
      && domains.has(data.custom_claims.hd.toLowerCase());
  });
}

function authContext(request: Request, config: Config) {
  const jar = new NextRequest(request).cookies;
  const pending = new Map<string, { value: string; options: CookieOptions }>();
  const secure = config.origin.startsWith('https:');
  const client = createServerClient(config.supabaseUrl, config.key, {
    cookieOptions: { name: cookieName, httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 604800 },
    cookies: {
      encode: 'tokens-only',
      getAll: () => jar.getAll(),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) {
          jar.set(name, value);
          pending.set(name, { value, options });
        }
      },
    },
  });

  function finish(response: Response, clear = false) {
    const result = new NextResponse(response.body, { status: response.status, headers: response.headers });
    result.headers.set('Cache-Control', 'no-store');
    result.headers.set('X-Content-Type-Options', 'nosniff');
    result.headers.set('Referrer-Policy', 'no-referrer');
    result.headers.set('Pragma', 'no-cache');
    result.headers.set('Expires', '0');
    if (clear) {
      for (const { name } of jar.getAll()) {
        if (name === cookieName || name.startsWith(`${cookieName}.`) || name.startsWith(`${cookieName}-`)) {
          pending.set(name, { value: '', options: { maxAge: 0 } });
        }
      }
    }
    for (const [name, { value, options }] of pending) {
      result.cookies.set(name, value, {
        ...options, httpOnly: true, secure, sameSite: 'lax', path: '/', domain: undefined,
        ...(name.includes('code-verifier') && options.maxAge !== 0 ? { maxAge: 600 } : {}),
      });
    }
    return result;
  }
  return { client, finish };
}

export const handleAuth = withApiErrors('/api/auth/*', async (request) => {
  const url = new URL(request.url);
  const action = url.pathname;
  const routes: Record<string, string> = {
    '/api/auth/google': 'GET', '/api/auth/callback': 'GET',
    '/api/auth/session': 'GET', '/api/auth/logout': 'POST',
  };
  const method = routes[action];
  if (!method) return apiError(404, request, '/api/auth/*');
  if (request.method !== method) return apiError(405, request, '/api/auth/*', method);

  // Validate the callback before constructing a client or contacting providers.
  const code = url.searchParams.get('code');
  if (action === '/api/auth/callback'
    && (url.searchParams.has('error') || !code || code.length > 2048)) {
    return apiError(401, request, '/api/auth/*');
  }
  const config = authConfig();
  if (!config) return apiError(503, request, '/api/auth/*');

  // Cookie-based mutations require an exact trusted origin (no wildcard CORS).
  if (action === '/api/auth/logout' && request.headers.get('origin') !== config.origin) {
    return apiError(400, request, '/api/auth/*');
  }
  const { client, finish } = authContext(request, config);
  try {
    if (action === '/api/auth/google') {
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${config.origin}/api/auth/callback`,
          skipBrowserRedirect: true,
          scopes: 'openid email profile',
          queryParams: { prompt: 'select_account', hd: '*' },
        },
      });
      if (error || !data.url || new URL(data.url).origin !== config.supabaseUrl) {
        return finish(apiError(503, request, '/api/auth/*'), true);
      }
      return finish(NextResponse.redirect(data.url, 303));
    }

    if (action === '/api/auth/callback') {
      const flowId = url.searchParams.get('sb_flow_id');
      const { error } = await client.auth.exchangeCodeForSession(code!, flowId === null ? undefined : { flowId });
      if (error) return finish(apiError(401, request, '/api/auth/*'), true);
    }

    if (action === '/api/auth/logout') {
      const { error } = await client.auth.signOut({ scope: 'local' });
      return finish(error ? apiError(503, request, '/api/auth/*') : new Response(null, { status: 204 }), true);
    }

    const { data, error } = await client.auth.getUser();
    if (error || !institutionalUser(data.user)) {
      // Best effort revocation; always erase any pending session cookies.
      await client.auth.signOut({ scope: 'local' });
      return finish(apiError(401, request, '/api/auth/*'), true);
    }
    if (action === '/api/auth/callback') {
      // Persist only Supabase credentials, not Google's unused provider tokens.
      const { data: current } = await client.auth.getSession();
      if (!current.session) return finish(apiError(401, request, '/api/auth/*'), true);
      const { error: persistError } = await client.auth.setSession({
        access_token: current.session.access_token, refresh_token: current.session.refresh_token,
      });
      if (persistError) return finish(apiError(401, request, '/api/auth/*'), true);
      return finish(NextResponse.redirect(`${config.origin}/api/auth/session`, 303));
    }
    return finish(Response.json({ user: { id: data.user!.id, email: data.user!.email } }));
  } catch {
    // Clear cookies even when the SDK throws rather than returning an error.
    return finish(apiError(500, request, '/api/auth/*'), true);
  }
});
