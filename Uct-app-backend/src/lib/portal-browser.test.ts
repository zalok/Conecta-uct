import { afterEach, expect, spyOn, test } from 'bun:test';
import { chromium, type Browser } from 'playwright';
import { browserLogin } from './portal-browser';
import { PortalClient } from './portal';

let launchSpy: ReturnType<typeof spyOn<typeof chromium, 'launch'>> | undefined;
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>> | undefined;
afterEach(() => { launchSpy?.mockRestore(); fetchSpy?.mockRestore(); fetchSpy = undefined; });

function browserFixture(fail = false, status = 200, captchaTimeout = false) {
  let closed = false;
  let bodyReads = 0;
  let captchaReady = false;
  let submissions = 0;
  const filled: Record<string, string> = {};
  const page = {
    setDefaultTimeout() {}, async goto() {}, url: () => 'https://estudiantes.uct.cl/',
    evaluate: async () => 'test-browser-user-agent',
    locator: (selector: string) => ({
      getAttribute: async () => 'validareApiLdap.php',
      fill: async (value: string) => { filled[selector] = value; },
      click: async () => { expect(captchaReady).toBe(true); submissions++; },
    }),
    waitForFunction: async () => {
      if (captchaTimeout) throw new Error('CAPTCHA not ready');
      captchaReady = true;
    },
    waitForResponse: async () => {
      if (fail) throw new Error('Challenge or timeout');
      return { status: () => status, body: async () => {
        bodyReads++;
        if (status !== 200) throw new Error('Response body is unavailable for redirect responses');
        return Buffer.from('<title>Redireccionando</title><body>RUT: 12345678</body>');
      } };
    },
  };
  const browser = {
    newContext: async () => ({ newPage: async () => page, cookies: async () => [{ name: 'PHPSESSID', value: 'temporarysession12345678' }] }),
    close: async () => { closed = true; },
  };
  launchSpy = spyOn(chromium, 'launch').mockResolvedValue(browser as unknown as Browser);
  return { filled, get closed() { return closed; }, get bodyReads() { return bodyReads; }, get submissions() { return submissions; } };
}
test('backend browser uses the actual form, obtains a temporary session and always closes', async () => {
  const fixture = browserFixture();
  const subject = await new PortalClient().authenticate({ email: 'demo@alu.uct.cl', password: 'secret' });
  expect(subject).toBe('12345678');
  expect(fixture.filled).toEqual({ '#correo': 'demo@alu.uct.cl', '#pass': 'secret' });
  expect(fixture.closed).toBe(true);
  expect(launchSpy!.mock.calls[0][0]?.headless).toBe(true);
});
test('a CAPTCHA challenge/timeout fails closed and discards browser state', async () => {
  const fixture = browserFixture(true);
  await expect(browserLogin('demo@alu.uct.cl', 'secret')).rejects.toMatchObject({ stage: 'browser_submit' });
  expect(fixture.closed).toBe(true);
});
test('portal redirects reject authentication without reading an unavailable body', async () => {
  const fixture = browserFixture(false, 302);
  await expect(new PortalClient().authenticate({ email: 'demo@alu.uct.cl', password: 'secret' })).rejects.toMatchObject({ status: 401 });
  expect(fixture.bodyReads).toBe(0);
  expect(fixture.closed).toBe(true);
});
test('portal outages remain dependency failures', async () => {
  const fixture = browserFixture(false, 503);
  await expect(new PortalClient().authenticate({ email: 'demo@alu.uct.cl', password: 'secret' })).rejects.toMatchObject({ status: 503, stage: 'browser_response' });
  expect(fixture.bodyReads).toBe(0);
  expect(fixture.closed).toBe(true);
});
test('credentials are never submitted when the institutional CAPTCHA is not ready', async () => {
  const fixture = browserFixture(false, 200, true);
  await expect(new PortalClient().authenticate({ email: 'demo@alu.uct.cl', password: 'secret' })).rejects.toMatchObject({ status: 503, stage: 'browser_captcha' });
  expect(fixture.submissions).toBe(0);
  expect(fixture.closed).toBe(true);
});
test('academic requests retain the browser session user agent', async () => {
  browserFixture();
  const portal = new PortalClient();
  const subject = await portal.authenticate({ email: 'demo@alu.uct.cl', password: 'secret' });
  fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async (_input, init) => {
    expect(new Headers(init?.headers).get('User-Agent')).toBe('test-browser-user-agent');
    expect(new Headers(init?.headers).get('Cookie')).toBe('PHPSESSID=temporarysession12345678');
    return new Response(null, { status: 401 });
  }) as typeof fetch);
  await expect(portal.snapshot(subject)).rejects.toMatchObject({ stage: 'academic_entry', upstreamStatus: 401 });
});
