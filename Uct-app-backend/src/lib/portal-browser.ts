import { chromium, type Browser } from 'playwright';
import type { DiagnosticStage } from './api-errors';

const origin = 'https://estudiantes.uct.cl';
let activeBrowsers = 0;
export class BrowserLoginError extends Error {
  constructor(public readonly stage: DiagnosticStage) { super('Browser login failed'); }
}

// Run the portal's own form/JavaScript. No CAPTCHA solver, stealth or challenge bypass.
export async function browserLogin(email: string, password: string) {
  // ponytail: process-local ceiling; a shared worker pool is needed to coordinate multiple instances.
  if (activeBrowsers >= 2) throw new BrowserLoginError('browser_capacity');
  activeBrowsers++;
  let browser: Browser | undefined;
  let stage: DiagnosticStage = 'browser_launch';
  try {
    browser = await chromium.launch({
      headless: true, executablePath: process.env.PORTAL_CHROMIUM_EXECUTABLE_PATH || undefined,
      timeout: 15_000,
    });
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    stage = 'browser_navigation';
    await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 20_000 });
    if (new URL(page.url()).origin !== origin) throw new Error('Unexpected portal destination');
    stage = 'browser_form';
    const form = page.locator('form#hongkiat-form');
    const action = await form.getAttribute('action');
    if (!action || new URL(action, origin).href !== `${origin}/validareApiLdap.php`) throw new Error('Unexpected portal form');
    await page.locator('#correo').fill(email);
    await page.locator('#pass').fill(password);
    stage = 'browser_captcha';
    // The portal inserts these fields asynchronously after grecaptcha.execute resolves.
    // DOMContentLoaded does not mean a CAPTCHA token is ready to submit.
    await page.waitForFunction(() => {
      const form = document.querySelector('form#hongkiat-form');
      return !!form?.querySelector<HTMLInputElement>('input[name="token"]')?.value
        && form.querySelector<HTMLInputElement>('input[name="action"]')?.value === 'registro';
    }, undefined, { timeout: 20_000 });
    stage = 'browser_submit';
    const [response] = await Promise.all([
      page.waitForResponse(response => response.url() === `${origin}/validareApiLdap.php` && response.request().method() === 'POST', { timeout: 30_000 }),
      page.locator('#submitbtn').click(),
    ]);
    stage = 'browser_response';
    // Redirect responses have no readable body in Playwright. Preserve rejection status.
    if (response.status() !== 200) return { status: response.status(), html: '', session: '', userAgent: '' };
    const body = await response.body();
    if (body.length > 2 * 1024 * 1024) throw new Error('Unexpected portal response');
    const cookie = (await context.cookies(origin)).find(cookie => cookie.name === 'PHPSESSID');
    const userAgent = await page.evaluate(() => navigator.userAgent);
    return { status: response.status(), html: body.toString('utf8'), session: cookie?.value ?? '', userAgent };
  } catch {
    throw new BrowserLoginError(stage);
  } finally {
    // Discard credentials, page storage and the temporary institutional session.
    try { await browser?.close(); } finally { activeBrowsers--; }
  }
}
