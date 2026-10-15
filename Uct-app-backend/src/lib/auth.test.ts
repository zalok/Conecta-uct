import { afterEach, expect, spyOn, test } from 'bun:test';
import type { User } from '@supabase/supabase-js';
import { authConfig, handleAuth, institutionalUser } from './auth';

const origin = 'http://localhost:3001';
const envBefore = { ...process.env };
const log = spyOn(console, 'error').mockImplementation(() => {});
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>> | undefined;

afterEach(() => {
  for (const name of ['AUTH_ORIGIN', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
    if (envBefore[name] === undefined) delete process.env[name];
    else process.env[name] = envBefore[name];
  }
  fetchSpy?.mockRestore();
  fetchSpy = undefined;
  log.mockClear();
});

function configure() {
  process.env.AUTH_ORIGIN = origin;
  process.env.SUPABASE_URL = 'https://project.example.com';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
}

function user(domain = 'alu.uct.cl'): User {
  return {
    id: '9248d8ad-ae47-4abf-a2e2-fdb7f24a4124', aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z', email: `demo@${domain}`,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: {},
    identities: [{
      id: 'google-sub', identity_id: 'identity-id', user_id: '9248d8ad-ae47-4abf-a2e2-fdb7f24a4124',
      provider: 'google', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
      identity_data: { email: `demo@${domain}`, email_verified: true, custom_claims: { hd: domain } },
    }],
  };
}

test('institutional access requires verified Google identity and exact email and hosted domains', () => {
  expect(institutionalUser(user())).toBe(true);
  expect(institutionalUser(user('uct.cl'))).toBe(true);
  for (const domain of ['gmail.com', 'uct.cl.evil.com', 'eviluct.cl', 'sub.uct.cl']) {
    expect(institutionalUser(user(domain))).toBe(false);
  }
  expect(institutionalUser(null)).toBe(false);
  const candidates = [
    { ...user(), email_confirmed_at: undefined },
    { ...user(), app_metadata: { provider: 'email' } },
    { ...user(), identities: [] },
    { ...user(), email: 'demo@@uct.cl' },
  ];
  for (const candidate of candidates) expect(institutionalUser(candidate)).toBe(false);
  for (const identity of [
    { email: 'demo@alu.uct.cl', email_verified: false, custom_claims: { hd: 'alu.uct.cl' } },
    { email: 'demo@alu.uct.cl', email_verified: true },
    { email: 'demo@alu.uct.cl', email_verified: true, custom_claims: { hd: 'gmail.com' } },
    { email: 'different@alu.uct.cl', email_verified: true, custom_claims: { hd: 'alu.uct.cl' } },
  ]) {
    const candidate = user();
    candidate.identities![0].identity_data = identity;
    candidate.user_metadata = { email_verified: true, custom_claims: { hd: 'alu.uct.cl' } };
    expect(institutionalUser(candidate)).toBe(false);
  }
});

test('configuration fails closed without secrets and rejects unsafe origins', () => {
  expect(authConfig({})).toBeNull();
  const config = { AUTH_ORIGIN: origin, SUPABASE_URL: 'https://project.example.com', SUPABASE_PUBLISHABLE_KEY: 'key' };
  expect(authConfig(config)).not.toBeNull();
  for (const unsafe of ['http://public.example.com', 'https://user:password@example.com', 'https://example.com/path', 'https://example.com?next=evil']) {
    expect(authConfig({ ...config, AUTH_ORIGIN: unsafe })).toBeNull();
  }
});

test('missing configuration and OAuth denial use generic errors without provider details', async () => {
  delete process.env.AUTH_ORIGIN;
  const unavailable = await handleAuth(new Request(`${origin}/api/auth/google`));
  expect(unavailable.status).toBe(503);
  for (const suffix of ['', '?error=access_denied&error_description=secret', '?code=']) {
    const response = await handleAuth(new Request(`${origin}/api/auth/callback${suffix}`));
    expect(response.status).toBe(401);
    expect(await response.text()).not.toMatch(/secret|access_denied|configuration|Supabase/);
  }
});

test('login uses PKCE, fixed callback, minimal scopes and HttpOnly cookies', async () => {
  configure();
  const response = await handleAuth(new Request(`${origin}/api/auth/google?next=https://evil.com`));
  expect(response.status).toBe(303);
  const redirect = new URL(response.headers.get('location')!);
  expect(redirect.origin).toBe(process.env.SUPABASE_URL!);
  const callback = new URL(redirect.searchParams.get('redirect_to')!);
  expect(callback.origin + callback.pathname).toBe(`${origin}/api/auth/callback`);
  expect(redirect.searchParams.get('provider')).toBe('google');
  expect(redirect.searchParams.get('code_challenge_method')).toBe('s256');
  expect(redirect.searchParams.get('scopes')).toBe('openid email profile');
  expect(response.headers.get('cache-control')).toBe('no-store');
  const cookies = response.headers.getSetCookie();
  expect(cookies.length).toBeGreaterThan(0);
  for (const cookie of cookies) {
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).not.toMatch(/Domain=/i);
  }
});

test('missing PKCE verifier cannot establish a session and logout requires trusted origin', async () => {
  configure();
  const response = await handleAuth(new Request(`${origin}/api/auth/callback?code=untrusted`));
  expect(response.status).toBe(401);
  expect(await response.text()).not.toMatch(/verifier|untrusted/);
  for (const untrusted of [undefined, 'https://evil.com']) {
    const logout = await handleAuth(new Request(`${origin}/api/auth/logout`, {
      method: 'POST', headers: untrusted ? { Origin: untrusted } : {},
    }));
    expect(logout.status).toBe(400);
  }
});

test('HTTPS uses Secure cookies and unsupported auth methods stay generic', async () => {
  configure();
  process.env.AUTH_ORIGIN = 'https://api.example.com';
  const login = await handleAuth(new Request(`${origin}/api/auth/google`));
  expect(login.status).toBe(303);
  for (const cookie of login.headers.getSetCookie()) expect(cookie).toMatch(/; Secure/i);
  const rejected = await handleAuth(new Request(`${origin}/api/auth/logout`));
  expect(rejected.status).toBe(405);
  expect(rejected.headers.get('allow')).toBe('POST');
});

test('callback verifies user with Auth, persists only allowed sessions and returns no tokens', async () => {
  configure();
  for (const domain of ['alu.uct.cl', 'uct.cl', 'gmail.com']) {
    const authenticated = user(domain);
    let userLookups = 0;
    fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async (input: RequestInfo | URL) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('/token?')) {
        const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
        return Response.json({
          access_token: `e30.${payload}.c2lnbmF0dXJl`, refresh_token: 'refresh-secret',
          expires_in: 3600, token_type: 'bearer', user: authenticated,
          provider_token: 'google-secret',
        });
      }
      if (url.endsWith('/user')) { userLookups++; return Response.json(authenticated); }
      if (url.includes('/logout')) return new Response(null, { status: 204 });
      throw new Error('Unexpected network request');
    }) as typeof fetch);
    const login = await handleAuth(new Request(`${origin}/api/auth/google`));
    const authorize = new URL(login.headers.get('location')!);
    const callback = new URL(authorize.searchParams.get('redirect_to')!);
    callback.searchParams.set('code', 'one-time-code');
    const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
    const response = await handleAuth(new Request(callback, { headers: { Cookie: cookie } }));
    expect(userLookups).toBe(domain === 'gmail.com' ? 1 : 2);
    expect(response.status).toBe(domain === 'gmail.com' ? 401 : 303);
    expect(await response.text()).not.toMatch(/refresh-secret|google-secret|one-time-code/);
    if (domain === 'gmail.com') {
      for (const value of response.headers.getSetCookie()) expect(value).toMatch(/Max-Age=0/i);
    } else {
      expect(response.headers.get('location')).toBe(`${origin}/api/auth/session`);
      const sessionCookie = response.headers.getSetCookie().find(value => value.startsWith('uct-auth='))!;
      expect(sessionCookie).toMatch(/HttpOnly/i);
      const encoded = sessionCookie.split(';')[0].slice('uct-auth=base64-'.length);
      expect(Buffer.from(encoded, 'base64url').toString()).not.toContain('google-secret');
      const sessionCookies = response.headers.getSetCookie().filter(value => !value.includes('Max-Age=0'))
        .map(value => value.split(';')[0]).join('; ');
      const session = await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: sessionCookies } }));
      expect(session.status).toBe(200);
      expect(await session.json()).toEqual({ user: { id: authenticated.id, email: authenticated.email } });
      const logout = await handleAuth(new Request(`${origin}/api/auth/logout`, {
        method: 'POST', headers: { Origin: origin, Cookie: sessionCookies },
      }));
      expect(logout.status).toBe(204);
      expect(await logout.text()).toBe('');
      for (const cookie of logout.headers.getSetCookie()) expect(cookie).toMatch(/Max-Age=0/i);
    }
    fetchSpy.mockRestore();
    fetchSpy = undefined;
  }
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/refresh-secret|google-secret|one-time-code|gmail.com/);
});
