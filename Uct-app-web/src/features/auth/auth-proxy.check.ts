import assert from "node:assert/strict";
import { authProxyConfig, proxyAuth } from "./server";
import { authRequest, validSession } from "./client";

const previousFetch = globalThis.fetch;
const previousEnv = { frontend: process.env.AUTH_FRONTEND_ORIGIN, backend: process.env.AUTH_BACKEND_ORIGIN };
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
  assert.equal(validSession(sample), true);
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
  globalThis.fetch = (async () => { throw new Error("private-provider-detail"); }) as unknown as typeof fetch;
  const failed = await proxyAuth(loginRequest("https://app.example.com"));
  assert.equal(failed.status, 502);
  assert.doesNotMatch(await failed.text(), /private-provider-detail|test-only/);
  globalThis.fetch = (async () => new Response(null, { status: 401 })) as unknown as typeof fetch;
  assert.equal(await authRequest("session"), null);
  globalThis.fetch = (async () => Response.json(sample)) as unknown as typeof fetch;
  assert.deepEqual(await authRequest("login", { email: "demo@alu.uct.cl", password: "test-only", refresh: false }), sample);
  console.log("Auth: fixed backend, Origin, bounded bodies, cookie isolation, Secure/HttpOnly and session decoding verified.");
} finally {
  globalThis.fetch = previousFetch;
  for (const [key, value] of [["AUTH_FRONTEND_ORIGIN", previousEnv.frontend], ["AUTH_BACKEND_ORIGIN", previousEnv.backend]] as const) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
}
