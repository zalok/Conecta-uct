import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://localhost:3001';
const health = await fetch(`${base}/api/health`);
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { status: 'ok' });
assert.equal(health.headers.get('x-powered-by'), null);

for (const path of ['/api', '/api/unknown?token=secret', '/api/v1/me', '/api/v1/me/photo']) {
  for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    const response = await fetch(`${base}${path}`, { method });
    assert.equal(response.status, 404, `${method} ${path}`);
    await checkError(response, method);
  }
}
for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
  const response = await fetch(`${base}/api/health`, { method });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
  await checkError(response, method);
}
const head = await fetch(`${base}/api/health`, { method: 'HEAD' });
assert.equal(head.status, 200);
assert.equal(await head.text(), '');
for (const path of ['/api/auth/session', '/api/auth/malla']) {
  const response = await fetch(`${base}${path}`, { method: 'POST' });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET');
  await checkError(response, 'POST');
}
for (const path of ['/api/auth/login', '/api/auth/logout']) {
  const response = await fetch(`${base}${path}`);
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'POST');
  await checkError(response, 'GET');
}
for (const path of ['/api/auth/google', '/api/auth/callback?code=secret']) {
  const response = await fetch(`${base}${path}`);
  assert.equal(response.status, 404);
  await checkError(response, 'GET');
}
for (const path of ['/api/auth/session', '/api/auth/malla', '/api/atencion/appointments', '/api/atencion/google-slots']) {
  const missingSession = await fetch(`${base}${path}`);
  assert.ok([401, 503].includes(missingSession.status));
  await checkError(missingSession, 'GET');
}
const invalidLogin = await fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: { Origin: process.env.AUTH_ORIGIN ?? new URL(base).origin, 'Content-Type': 'application/json' }, body: '{}',
});
assert.ok([400, 503].includes(invalidLogin.status), 'Invalid POST body must be handled without consuming the request in cookie parsing');
await checkError(invalidLogin, 'POST');
console.log('HTTP: health, HEAD, unknown routes, auth methods, removed OAuth and absent session verified.');

async function checkError(response: Response, method: string) {
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-powered-by'), null);
  if (method === 'HEAD') {
    assert.equal(await response.text(), '');
    return;
  }
  const body = await response.json();
  assert.deepEqual(body, { error: {
    code: 'REQUEST_FAILED', message: 'No se pudo completar la solicitud.',
    requestId: body.error.requestId,
  } });
  assert.match(body.error.requestId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
}
