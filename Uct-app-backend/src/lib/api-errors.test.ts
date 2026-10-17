import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { apiError, withApiErrors, type ApiErrorStatus, type DiagnosticStage } from './api-errors';

const log = spyOn(console, 'error').mockImplementation(() => {});
afterEach(() => log.mockClear());

describe('API errors', () => {
  test('diagnostic stages use a fixed allowlist and stay private', async () => {
    const request = new Request('http://localhost/api/auth/login');
    const response = apiError(503, request, '/api/auth/*', undefined, 'browser_launch', 502);
    const body = await response.json();
    expect(JSON.parse(log.mock.calls.at(-1)![0] as string)).toMatchObject({ stage: 'browser_launch', requestId: body.error.requestId });
    expect(body.error).not.toHaveProperty('stage');
    expect(body.error).not.toHaveProperty('upstreamStatus');
    expect(JSON.parse(log.mock.calls.at(-1)![0] as string).upstreamStatus).toBe(502);
    apiError(503, request, '/api/auth/*', undefined, 'token=secret' as DiagnosticStage, 9000);
    expect(log.mock.calls.at(-1)![0]).not.toContain('secret');
    expect(JSON.parse(log.mock.calls.at(-1)![0] as string)).not.toHaveProperty('upstreamStatus');
  });
  test('every public failure uses the same body and safe headers', async () => {
    const ids = new Set<string>();
    const statuses: ApiErrorStatus[] = [400, 401, 404, 405, 413, 415, 429, 500, 503];
    for (const status of statuses) {
      const request = new Request('http://localhost/api/private-user?token=secret', {
        headers: { Authorization: 'Bearer secret', Cookie: 'secret', 'X-Request-ID': 'attacker-id' },
      });
      const response = apiError(status, request, '/api/*', 'GET, HEAD');
      const body = await response.json();
      expect(response.status).toBe(status);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(body).toEqual({ error: {
        code: 'REQUEST_FAILED', message: 'No se pudo completar la solicitud.',
        requestId: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
      } });
      ids.add(body.error.requestId);
      const entry = JSON.parse(log.mock.calls.at(-1)![0] as string);
      expect(Object.keys(entry).sort()).toEqual(['category', 'method', 'requestId', 'route', 'status', 'timestamp']);
      expect(entry.requestId).toBe(body.error.requestId);
      expect(entry.route).toBe('/api/*');
      expect(JSON.stringify(entry)).not.toMatch(/secret|private-user|attacker-id/);
      if (status === 405) expect(response.headers.get('allow')).toBe('GET, HEAD');
      if (status === 401) expect(response.headers.get('www-authenticate')).toBe('Bearer');
    }
    expect(ids.size).toBe(statuses.length);
  });

  test('sync and async exceptions cannot expose their contents', async () => {
    const secret = 'SELECT password FROM auth.users; C:/private/config token=secret';
    const handlers = [
      () => { throw new Error(secret); },
      () => Promise.reject({ code: '23505', details: secret }),
    ];
    for (const handler of handlers) {
      const response = await withApiErrors('/api/health', handler)(new Request('http://localhost/api/health'));
      expect(response.status).toBe(500);
      expect(await response.text()).not.toMatch(/SELECT|password|23505|private|secret/);
    }
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/SELECT|password|23505|private|secret/);
  });

  test('HEAD errors have no body and success is unchanged', async () => {
    const response = apiError(404, new Request('http://localhost/api/missing', { method: 'HEAD' }), '/api/*');
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('');
    const ok = Response.json({ status: 'ok' });
    expect(await withApiErrors('/api/health', () => ok)(new Request('http://localhost/api/health'))).toBe(ok);
  });
});
