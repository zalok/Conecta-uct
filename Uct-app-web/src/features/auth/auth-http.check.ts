import assert from "node:assert/strict";

const origin = new URL(process.argv[2] ?? "http://localhost:3000").origin;
const page = await fetch(`${origin}/login`);
assert.equal(page.status, 200);
assert.match(await page.text(), /Iniciar sesión · Conecta UCT/);
const session = await fetch(`${origin}/api/auth/session`);
assert.equal(session.status, 401, "Una sesión ausente debe llegar al backend sin error del proxy");
assert.equal(session.headers.get("cache-control"), "no-store");
assert.equal((await session.json()).error.code, "REQUEST_FAILED");
const invalid = await fetch(`${origin}/api/auth/login`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: "{}" });
assert.equal(invalid.status, 400);
assert.equal((await invalid.json()).error.code, "REQUEST_FAILED");
const crossSite = await fetch(`${origin}/api/auth/login`, { method: "POST", headers: { Origin: "https://invalid.example", "Content-Type": "application/json" }, body: "{}" });
assert.equal(crossSite.status, 400);
console.log("HTTP frontend: login page, backend session, validation and Origin verified without credentials.");
