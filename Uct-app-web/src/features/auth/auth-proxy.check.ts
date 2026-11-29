import assert from "node:assert/strict";
import { authProxyConfig, proxyAuth } from "./server";
import { authRequest, validSession } from "./client";
import { readSession } from './session';
import { sessionProfile } from '../perfil/profile';
import { DEV_FRONTEND_ORIGIN } from '@/lib/dev-origin';

const previousFetch = globalThis.fetch;
const previousEnv = { frontend: process.env.AUTH_FRONTEND_ORIGIN, backend: process.env.AUTH_BACKEND_ORIGIN };
const previousNodeEnv = process.env.NODE_ENV;
const token = "a".repeat(43);
const nextToken = "b".repeat(43);
const sample = { user: { id: "00000000-0000-4000-8000-000000000001", email: "demo@alu.uct.cl" }, syncedAt: "2026-01-01T12:00:00Z", academics: { schemaVersion: 1, academicYear: null, programs: [] } };
const loginRequest = (origin = "http://localhost:3000", body = JSON.stringify({ email: "demo@alu.uct.cl", password: "test-only" })) => new Request("http://localhost:3000/api/auth/login", {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Cookie: `uct-session=${token}; PHPSESSID=not-forwarded; other=not-forwarded` }, body,
});
try {
  process.env.AUTH_FRONTEND_ORIGIN = "http://localhost:3000";
  process.env.AUTH_BACKEND_ORIGIN = "http://localhost:3001";
  assert.equal(authProxyConfig({ AUTH_BACKEND_ORIGIN: "http://public.example.com" }), null);
  assert.equal(authProxyConfig({ AUTH_BACKEND_ORIGIN: "https://user:pass@example.com" }), null);
  assert.ok(authProxyConfig({ NODE_ENV: 'development' })?.frontendOrigins.includes(DEV_FRONTEND_ORIGIN));
  assert.equal(authProxyConfig({ NODE_ENV: 'production' })?.frontendOrigins.includes(DEV_FRONTEND_ORIGIN), false);
  assert.ok(authProxyConfig({ NODE_ENV: 'development', AUTH_FRONTEND_ORIGIN: DEV_FRONTEND_ORIGIN }));
  assert.equal(authProxyConfig({ NODE_ENV: 'production', AUTH_FRONTEND_ORIGIN: DEV_FRONTEND_ORIGIN }), null);
  assert.equal(authProxyConfig({ NODE_ENV: 'development', AUTH_BACKEND_ORIGIN: DEV_FRONTEND_ORIGIN }), null);
  assert.equal(validSession(sample), true);
  const identity = { rut: '12345678-5', fullName: 'Estudiante de Prueba' };
  const identified = { ...sample, user: { ...sample.user, ...identity }, academics: { ...sample.academics, student: identity } };
  assert.ok(validSession(identified));
  assert.equal(sessionProfile(identified).name, identity.fullName);
  assert.equal(sessionProfile(identified).rut, '12.345.678-5');
  assert.equal(sessionProfile({ ...identified, user: { ...identified.user, rut: '1234567-K' } }).rut, '1.234.567-K');
  assert.equal(validSession({ ...identified, user: { ...identified.user, fullName: 123 } }), false);
  assert.equal(validSession({ ...identified, academics: { ...identified.academics, student: { rut: 'invalid', fullName: identity.fullName } } }), false);
  assert.equal(validSession({ ...sample, academics: { schemaVersion: 1, programs: [{}] } }), false);
  let calls = 0;
  globalThis.fetch = (async (input, init) => {
    calls++;
    assert.equal(String(input), "http://localhost:3001/api/auth/login");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("Origin"), "http://localhost:3001");
    assert.equal(headers.get("Cookie"), `uct-session=${token}`);
    assert.equal(new URLSearchParams(String(input).split("?")[1]).has("password"), false);
    assert.equal(JSON.parse(String(init?.body)).password, "test-only");
    return Response.json(sample, { headers: { "Set-Cookie": `uct-session=${nextToken}; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax` } });
  }) as typeof fetch;
  const response = await proxyAuth(loginRequest());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), sample);
  assert.match(response.headers.getSetCookie()[0], /HttpOnly/i);
  assert.match(response.headers.getSetCookie()[0], /SameSite=Lax/i);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal((await proxyAuth(loginRequest("https://evil.example"))).status, 400);
  assert.equal((await proxyAuth(loginRequest("http://localhost:3000", "x".repeat(17_000)))).status, 413);
  const head = await proxyAuth(new Request("http://localhost:3000/api/auth/login", { method: "HEAD" }));
  assert.equal(head.status, 405); assert.equal(await head.text(), "");
  assert.equal(calls, 1);
  process.env.AUTH_FRONTEND_ORIGIN = "https://app.example.com";
  const secure = await proxyAuth(loginRequest("https://app.example.com"));
  assert.match(secure.headers.getSetCookie()[0], /; Secure/i);
  Object.assign(process.env, { NODE_ENV: 'development' });
  const mobile = await proxyAuth(loginRequest(DEV_FRONTEND_ORIGIN));
  assert.equal(mobile.status, 200);
  assert.match(mobile.headers.getSetCookie()[0], /HttpOnly/i);
  assert.doesNotMatch(mobile.headers.getSetCookie()[0], /; Secure/i, 'La cookie HTTP local no debe exigir HTTPS');
  assert.equal((await proxyAuth(loginRequest('http://unknown.example.test:3000'))).status, 400);
  Object.assign(process.env, { NODE_ENV: 'production' });
  assert.equal((await proxyAuth(loginRequest(DEV_FRONTEND_ORIGIN))).status, 400, 'El acceso LAN de desarrollo no se habilita en producción');
  globalThis.fetch = (async () => { throw new Error("private-provider-detail"); }) as unknown as typeof fetch;
  const failed = await proxyAuth(loginRequest("https://app.example.com"));
  assert.equal(failed.status, 502);
  assert.doesNotMatch(await failed.text(), /private-provider-detail|test-only/);
  globalThis.fetch = (async () => Response.json({ error: { code: 'REQUEST_FAILED' } }, { status: 401 })) as unknown as typeof fetch;
  assert.equal(await authRequest("session"), null);
  assert.equal(await readSession(`uct-session=${token}`), null, 'Una cookie sin sesión válida no autoriza el portal');
  globalThis.fetch = (async () => Response.json({ user: {} })) as typeof fetch;
  await assert.rejects(() => readSession(`uct-session=${token}`), /inválida/);
  globalThis.fetch = (async () => { throw new Error('private'); }) as typeof fetch;
  await assert.rejects(() => readSession(`uct-session=${token}`), /comprobar/);
  globalThis.fetch = (async () => Response.json(sample)) as unknown as typeof fetch;
  assert.deepEqual(await authRequest("login", { email: "demo@alu.uct.cl", password: "test-only" }), sample);
  const cancelled = new AbortController();
  globalThis.fetch = (async (_input, init) => {
    assert.equal(init?.signal?.aborted, false);
    cancelled.abort();
    assert.equal(init?.signal?.aborted, true);
    throw new DOMException('Solicitud cancelada', 'AbortError');
  }) as typeof fetch;
  await assert.rejects(() => authRequest('session', undefined, cancelled.signal), { name: 'AbortError' });
  globalThis.fetch = (async () => Response.json(sample)) as unknown as typeof fetch;
  const session = await readSession(`uct-session=${token}`);
  assert.ok(session);
  assert.equal(sessionProfile(session).email, sample.user.email);
  assert.equal(sessionProfile(session).rut, '');
  const program = { registration: '123456', code: 'P01', name: 'Carrera de ejemplo', plan: '2026', admissionYear: 2026, status: 'Vigente', courses: [] };
  const profile = sessionProfile({ ...session, academics: { ...session.academics, programs: [program] } });
  assert.equal(profile.program, program.name);
  assert.equal(profile.academicStatus, program.status);
  const scheduleBlock = { courseCode: 'DEMO01', courseName: 'Asignatura de ejemplo', section: '1', group: '', dayOfWeek: 6, startTime: '08:30', endTime: '10:00', periodStart: '', periodEnd: '', room: '', building: '', campus: '' };
  const schedule = { academicYear: 2026, semester: 2, mention: '0', module: '177', provisional: true, timeZone: 'America/Santiago', classes: [scheduleBlock] };
  const scheduledSession = (value: unknown) => ({ ...sample, academics: { ...sample.academics, programs: [{ ...program, schedule: value }] } });
  assert.ok(validSession(scheduledSession(schedule)));
  assert.ok(validSession(scheduledSession(undefined)), 'Aceptar sesiones antiguas sin horario');
  assert.ok(validSession(scheduledSession({ ...schedule, classes: [] })), 'Un horario vacío es válido');
  assert.equal(validSession(scheduledSession(null)), false);
  assert.equal(validSession(scheduledSession({ ...schedule, timeZone: 'UTC' })), false);
  assert.equal(validSession(scheduledSession({ ...schedule, classes: {} })), false);
  for (const invalid of [{ dayOfWeek: 7 }, { dayOfWeek: 0 }, { startTime: '25:00' }, { endTime: '08:00' }, { endTime: '08:30' }, { room: null }, { courseName: '' }]) {
    assert.equal(validSession(scheduledSession({ ...schedule, classes: [{ ...scheduleBlock, ...invalid }] })), false);
  }
  console.log("Auth: fixed backend, Origin, bounded bodies, cookie isolation, Secure/HttpOnly and session decoding verified.");
} finally {
  if (previousNodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
  else Object.assign(process.env, { NODE_ENV: previousNodeEnv });
  globalThis.fetch = previousFetch;
  for (const [key, value] of [["AUTH_FRONTEND_ORIGIN", previousEnv.frontend], ["AUTH_BACKEND_ORIGIN", previousEnv.backend]] as const) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
}
