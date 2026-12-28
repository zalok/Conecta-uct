import { afterEach, expect, spyOn, test } from 'bun:test';
import { handleAuth } from './auth';
import { backendConfig, type Account } from './academic-store';

const origin = 'http://localhost:3001';
const originalEnv = { ...process.env };
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>> | undefined;
const log = spyOn(console, 'error').mockImplementation(() => {});
let fixture = 0;
function login(email: string, extra: Record<string, unknown> = {}, cookie?: string) {
  return new Request(`${origin}/api/auth/login`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify({ email, password: 'fixture-only', ...extra }),
  });
}
function mockStore() {
  process.env.AUTH_ORIGIN = origin;
  process.env.SUPABASE_URL = 'https://db.example.com';
  process.env.SUPABASE_SECRET_KEY = 'server-only-secret';
  const index = ++fixture;
  const accounts: Account[] = ['alu.uct.cl', 'uct.cl'].map((domain, i) => ({
    id: `00000000-0000-4000-8000-00000000000${i + 1}`, portal_subject: `1234567${i}`,
    email: `demo${index}-${i}@${domain}`, synced_at: '2026-10-16T12:00:00.000Z',
    snapshot: { schemaVersion: 1, academicYear: null, programs: [], student: { rut: `1234567${i}-K`, fullName: `Estudiante ficticio ${i}` } },
  }));
  const sessions = new Map<string, { account_id: string; expires_at: string }>();
  const publicPrograms = new Map<string, Account['snapshot']['programs']>();
  const mallaRecords = new Map<string, { final_grades: Record<string, number>; in_progress_codes: string[] }>();
  const requests: { url: URL; method: string }[] = [];
  let unavailable = false;
  fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    const method = init?.method ?? 'GET';
    requests.push({ url, method });
    // Any request to UCT (or another host) fails this check.
    expect(url.origin).toBe('https://db.example.com');
    const headers = new Headers(init?.headers);
    expect(headers.get('apikey')).toBe('server-only-secret');
    const isMentionLookup = url.searchParams.get('select') === 'programs:snapshot->programs';
    expect(headers.get(method === 'GET' ? 'Accept-Profile' : 'Content-Profile'))
      .toBe(url.pathname.endsWith('/prerrequisitos_malla') || isMentionLookup ? 'public' : 'synthetic');
    if (unavailable) return Response.json({ message: 'private-storage-error' }, { status: 403 });
    if (url.pathname === '/rest/v1/rpc/portal_login') {
      expect(method).toBe('POST');
      const body = JSON.parse(String(init?.body));
      expect(url.searchParams.has('p_password')).toBe(false);
      return Response.json(accounts.filter(a => a.email === body.p_email && body.p_password === 'fixture-only'));
    }
    if (url.pathname === '/rest/v1/portal_accounts') {
      expect(method).toBe('GET');
      if (isMentionLookup) {
        const ruts = url.searchParams.get('snapshot->student->>rut')?.slice(4, -1).split(',') ?? [];
        return Response.json(ruts.flatMap(rut => publicPrograms.has(rut) ? [{ programs: publicPrograms.get(rut) }] : []));
      }
      expect(url.searchParams.has('portal_subject')).toBe(false);
      const id = url.searchParams.get('id');
      return Response.json(accounts.filter(account => id
        ? `eq.${account.id}` === id
        : `eq.${account.email}` === url.searchParams.get('email')));
    }
    if (url.pathname === '/rest/v1/portal_sessions') {
      if (method === 'POST') {
        const data = JSON.parse(String(init?.body));
        expect(data.token_hash).toMatch(/^[a-f0-9]{64}$/);
        expect(data).not.toHaveProperty('token');
        sessions.set(data.token_hash, data);
        return new Response(null, { status: 201 });
      }
      const hash = url.searchParams.get('token_hash')?.replace(/^eq\./, '') ?? '';
      if (method === 'DELETE') { sessions.delete(hash); return new Response(null, { status: 204 }); }
      const session = sessions.get(hash);
      expect(url.searchParams.get('select')).toBe('account_id');
      return Response.json(session && session.expires_at > new Date().toISOString()
        ? [{ account_id: session.account_id }]
        : []);
    }
    if (url.pathname === '/rest/v1/prerrequisitos_malla') {
      expect(method).toBe('GET');
      expect(url.searchParams.get('carr_codigo')).toBe('eq.154');
      expect(url.searchParams.get('plan_codigo')).toBe('eq.3');
      expect(url.searchParams.get('prea_vigente')).toBe('eq.S');
      return Response.json([{ asig_codigo: 'INFO1184', asig_codigo_prerrec: 'INFO1165', men_codigo: 0 }], {
        headers: { 'Content-Range': '0-0/1' },
      });
    }
    if (url.pathname === '/rest/v1/malla_plan_courses') {
      expect(method).toBe('GET');
      expect(url.searchParams.get('courses.program_id')).toBe('eq.154');
      expect(url.searchParams.get('courses.curriculum_plan')).toBe('eq.3');
      return Response.json([{ semester: 7, display_row: null, requirement: {}, courses: { course_code: 'INFO1184', name: 'Inteligencia de negocios', credits: 5 } }], {
        headers: { 'Content-Range': '0-0/1' },
      });
    }
    if (url.pathname === '/rest/v1/malla_account_records') {
      expect(method).toBe('GET');
      const record = mallaRecords.get(url.searchParams.get('account_id')?.slice(3) ?? '');
      return Response.json(record ? [record] : []);
    }
    throw new Error('Unexpected storage request');
  }) as typeof fetch);
  return { accounts, sessions, publicPrograms, mallaRecords, requests, fail() { unavailable = true; } };
}
afterEach(() => {
  for (const key of ['AUTH_ORIGIN', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']) {
    if (originalEnv[key] === undefined) delete process.env[key]; else process.env[key] = originalEnv[key];
  }
  fetchSpy?.mockRestore(); fetchSpy = undefined; log.mockClear();
});

test('configuration rejects missing secrets and nonlocal HTTP origins', () => {
  expect(backendConfig({})).toBeNull();
  const env = { AUTH_ORIGIN: origin, SUPABASE_URL: 'https://db.example.com', SUPABASE_SECRET_KEY: 'secret' };
  expect(backendConfig(env)).not.toBeNull();
  for (const unsafe of ['http://example.com', 'https://user:password@example.com', 'https://example.com/path']) {
    expect(backendConfig({ ...env, AUTH_ORIGIN: unsafe })).toBeNull();
  }
});
test('both registered accounts log in offline with isolated snapshots and unchanged sync dates', async () => {
  const mock = mockStore();
  const previous = JSON.stringify(mock.accounts);
  const cookies: string[] = [];
  for (const account of mock.accounts) {
    const response = await handleAuth(login(account.email.toUpperCase()));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: { id: account.id, email: account.email, ...account.snapshot.student }, academics: account.snapshot, syncedAt: account.synced_at });
    const cookie = response.headers.getSetCookie()[0];
    expect(cookie).toMatch(/HttpOnly/); expect(cookie).toMatch(/SameSite=Lax/i); expect(cookie).toContain('Max-Age=604800');
    cookies.push(cookie.split(';')[0]);
  }
  expect(cookies[0]).not.toBe(cookies[1]);
  for (const [i, cookie] of cookies.entries()) {
    const response = await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: cookie } }));
    expect((await response.json()).user.id).toBe(mock.accounts[i].id);
  }
  expect(JSON.stringify(mock.accounts)).toBe(previous);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/fixture-only|server-only-secret|demo/);
});
test('the curriculum returns the signed-in account’s schedule and final grades for the supported plan', async () => {
  const mock = mockStore();
  const url = `${origin}/api/auth/malla`;
  expect((await handleAuth(new Request(url))).status).toBe(401);
  expect(mock.requests).toHaveLength(0);
  const program = { registration: '123456', code: '154', plan: '3', name: 'Ingeniería Civil Informática', admissionYear: 2025, status: '', courses: [] };
  const cookies: string[] = [];
  for (const [i, account] of mock.accounts.entries()) {
    const course = { courseCode: `COURSE${i}`, courseName: `Asignatura ${i}`, section: '1', group: '1',
      dayOfWeek: 1, startTime: '09:00', endTime: '10:00', periodStart: '1', periodEnd: '1', room: '', building: '', campus: '' };
    const schedule = { academicYear: 2026, semester: i + 1, mention: i === 0 ? '0' : '2', module: '', provisional: false,
      timeZone: 'America/Santiago' as const, classes: [course, { ...course, dayOfWeek: 2 }] };
    account.snapshot.programs.push({ ...program, plan: '4', schedule: { ...schedule, classes: [{ ...course, courseCode: 'OTHER_PLAN' }] } },
      { ...program, schedule, ...(i === 0 ? { finalGrades: { INFO1184: 5.4, OTHER_PLAN: 7 } } : {}) });
    if (i === 0) mock.publicPrograms.set('12.345.670-k', [{ ...program, schedule: { ...schedule, mention: '1', classes: [] } }]);
    const loginResponse = await handleAuth(login(account.email));
    cookies.push(loginResponse.headers.getSetCookie()[0].split(';')[0]);
  }
  for (const [i, cookie] of cookies.entries()) {
    const response = await handleAuth(new Request(`${url}?accountId=${mock.accounts[1 - i].id}`, { headers: { Cookie: cookie } }));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      prerequisites: [{ asig_codigo: 'INFO1184', asig_codigo_prerrec: 'INFO1165', men_codigo: 0 }],
      catalog: [{ code: 'INFO1184', name: 'Inteligencia de negocios', credits: 5, semester: 7, requirement: {} }],
      mention: i === 0 ? 'information' : 'software',
      period: { year: 2026, term: i + 1 },
      scheduledCourses: [{ code: `COURSE${i}`, name: `Asignatura ${i}` }],
      ...(i === 0 ? { finalGrades: { INFO1184: 5.4 } } : {}),
    });
  }
  expect(mock.requests.filter(({ url }) => url.searchParams.has('snapshot->student->>rut')).map(({ url }) => url.searchParams.get('snapshot->student->>rut')))
    .toEqual(['in.(12345670-K,12345670-k,12.345.670-K,12.345.670-k)']);
  const readCurriculum = async () => (await handleAuth(new Request(url, { headers: { Cookie: cookies[0] } }))).json();
  delete mock.accounts[0].snapshot.programs[1].schedule;
  expect(await readCurriculum()).toMatchObject({ mention: null, period: null, scheduledCourses: null });
  delete mock.accounts[0].snapshot.programs[1].finalGrades;
  expect(await readCurriculum()).not.toHaveProperty('finalGrades');
  mock.mallaRecords.set(mock.accounts[0].id, { final_grades: { INFO1184: 6.2 }, in_progress_codes: [] });
  expect(await readCurriculum()).toMatchObject({ scheduledCourses: [], finalGrades: { INFO1184: 6.2 } });
  mock.mallaRecords.set(mock.accounts[0].id, { final_grades: {}, in_progress_codes: ['INFO1184', 'OTHER_PLAN'] });
  const withoutFinalGrades = await readCurriculum();
  expect(withoutFinalGrades).toMatchObject({ scheduledCourses: [{ code: 'INFO1184', name: 'Inteligencia de negocios' }] });
  expect(withoutFinalGrades.finalGrades).toEqual({});
  const other = await handleAuth(new Request(`${url}?accountId=${mock.accounts[0].id}`, { headers: { Cookie: cookies[1] } }));
  expect(await other.json()).toMatchObject({ scheduledCourses: [{ code: 'COURSE1', name: 'Asignatura 1' }] });
  mock.accounts[0].snapshot.programs.pop();
  expect(await readCurriculum()).toBeNull();
});

test('wrong passwords and unregistered UCT emails create no sessions and return the same error', async () => {
  const mock = mockStore();
  const wrong = await handleAuth(login(mock.accounts[0].email, { password: 'wrong' }));
  const missing = await handleAuth(login(`absent${fixture}@alu.uct.cl`));
  expect(wrong.status).toBe(401); expect(missing.status).toBe(401);
  const first = await wrong.json(); const second = await missing.json();
  expect(first.error.code).toBe(second.error.code); expect(first.error.message).toBe(second.error.message);
  expect(mock.sessions.size).toBe(0);
});
test('legacy snapshots are returned as saved without importing missing student, grades or schedules', async () => {
  const mock = mockStore(); delete mock.accounts[0].snapshot.student;
  const previous = JSON.stringify(mock.accounts);
  const response = await handleAuth(login(mock.accounts[0].email));
  expect(response.status).toBe(200);
  expect((await response.json()).user.rut).toBe(mock.accounts[0].portal_subject);
  expect(JSON.stringify(mock.accounts)).toBe(previous);
});
test('session rotation, logout and expiry preserve the other account session', async () => {
  const mock = mockStore();
  const first = await handleAuth(login(mock.accounts[0].email));
  const cookie = first.headers.getSetCookie()[0].split(';')[0];
  await handleAuth(login(mock.accounts[1].email));
  const rotated = await handleAuth(login(mock.accounts[0].email, {}, cookie));
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: cookie } }))).status).toBe(401);
  const nextCookie = rotated.headers.getSetCookie()[0].split(';')[0];
  const logout = await handleAuth(new Request(`${origin}/api/auth/logout`, { method: 'POST', headers: { Origin: origin, Cookie: nextCookie } }));
  expect(logout.status).toBe(204); expect(logout.headers.getSetCookie()[0]).toContain('Max-Age=0');
  expect(mock.sessions.size).toBe(1);
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: nextCookie } }))).status).toBe(401);
  const expiring = await handleAuth(login(mock.accounts[0].email));
  for (const session of mock.sessions.values()) session.expires_at = '2000-01-01T00:00:00Z';
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: expiring.headers.getSetCookie()[0].split(';')[0] } }))).status).toBe(401);
});
test('rejects refresh, captcha, arbitrary IDs, invalid domains, wrong origins and oversized bodies without fetching', async () => {
  const mock = mockStore();
  for (const extra of [{ refresh: true }, { refresh: false }, { recaptchaToken: 'unused' }, { userId: 'forged' }, { email: 'demo@gmail.com' }, { password: '' }, { password: 42 }, { password: 'á'.repeat(37) }, { password: 'a\0b' }]) {
    expect((await handleAuth(login(mock.accounts[0].email, extra))).status).toBe(400);
  }
  const wrongOrigin = login(mock.accounts[0].email); wrongOrigin.headers.set('Origin', 'https://evil.example');
  expect((await handleAuth(wrongOrigin)).status).toBe(400);
  expect((await handleAuth(login(mock.accounts[0].email, { password: 'x'.repeat(17000) }))).status).toBe(400);
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: 'PHPSESSID=not-an-app-session' } }))).status).toBe(401);
  for (const path of ['google', 'callback']) expect((await handleAuth(new Request(`${origin}/api/auth/${path}`))).status).toBe(404);
  const wrongMethod = await handleAuth(new Request(`${origin}/api/auth/login`));
  expect(wrongMethod.status).toBe(405); expect(wrongMethod.headers.get('Allow')).toBe('POST');
  expect(mock.requests).toHaveLength(0);
});
test('offline login keeps rate limiting and storage failures do not create or update accounts', async () => {
  const mock = mockStore();
  for (let i = 0; i < 6; i++) expect((await handleAuth(login(mock.accounts[0].email, { password: 'wrong' }))).status).toBe(401);
  expect((await handleAuth(login(mock.accounts[0].email))).status).toBe(429);
  const previous = JSON.stringify(mock.accounts); mock.fail();
  const failed = await handleAuth(login(mock.accounts[1].email));
  expect(failed.status).toBe(503); expect(await failed.text()).not.toContain('private-storage-error');
  expect(JSON.stringify(mock.accounts)).toBe(previous); expect(mock.sessions.size).toBe(0);
});
