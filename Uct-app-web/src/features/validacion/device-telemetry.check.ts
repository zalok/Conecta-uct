import assert from 'node:assert/strict';
import {
  formatTelemetryRows,
  parseUserAgentSummary,
} from './device-telemetry';

// 1. iOS Safari en iPhone
{
  const parsed = parseUserAgentSummary(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    5
  );
  assert.deepEqual(parsed, { os: 'iOS', browser: 'Safari' });
}

// 2. iPadOS Safari reportándose como Macintosh con táctil
{
  const parsed = parseUserAgentSummary(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    5
  );
  assert.deepEqual(parsed, { os: 'iPadOS', browser: 'Safari' });
}

// 3. Android Chrome
{
  const parsed = parseUserAgentSummary(
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    5
  );
  assert.deepEqual(parsed, { os: 'Android', browser: 'Chrome' });
}

// 4. Windows Edge y Linux Firefox
{
  assert.deepEqual(
    parseUserAgentSummary(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
    ),
    { os: 'Windows', browser: 'Edge' }
  );
  assert.deepEqual(
    parseUserAgentSummary(
      'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0'
    ),
    { os: 'Linux', browser: 'Firefox' }
  );
}

// 5. Formateo omite campos ausentes sin placeholders rotos
{
  const rows = formatTelemetryRows({
    os: 'Android',
    browser: 'Chrome',
    deviceModel: 'SM-A546E',
    viewportWidth: 384,
    viewportHeight: 854,
    screenWidth: 384,
    screenHeight: 854,
    devicePixelRatio: 2.8125,
    displayMode: 'standalone',
    serviceWorkerActive: true,
    online: true,
    connectionEffectiveType: '4g',
    theme: 'dark',
    textScalePercent: 112.5,
    language: 'es-CL',
    timeZone: 'America/Santiago',
  });

  assert.equal(rows.some((r) => r.label === 'Modelo detectado' && r.value === 'SM-A546E'), true);
  assert.equal(rows.some((r) => r.label === 'Equipo'), false);
  assert.equal(
    rows.some((r) => r.label === 'Modo app' && r.value.includes('PWA instalada')),
    true
  );
}

console.log('OK: device-telemetry.check.ts (5 checks)');
