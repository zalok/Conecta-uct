import assert from 'node:assert/strict';
import {
  formatTelemetryRows,
  parseUserAgentSummary,
} from './device-telemetry';
import { formatRutInput, isValidChileanRut } from './rut';
import { UCT_CAREER_GROUPS, filterUctCareers } from './uct-careers';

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

// 6. Autoformateo y validación Módulo 11 de RUT chileno
{
  assert.equal(formatRutInput('1'), '1');
  assert.equal(formatRutInput('111111111'), '11.111.111-1');
  assert.equal(formatRutInput('11111112k'), '11.111.112-K');
  assert.equal(isValidChileanRut('11.111.111-1'), true);
  assert.equal(isValidChileanRut('11.111.112-K'), true);
  assert.equal(isValidChileanRut('12.345.678-5'), true);
  assert.equal(isValidChileanRut('11.111.111-2'), false);
  assert.equal(isValidChileanRut('12345-1'), false);
}

// 7. Catálogo de 58 carreras UCT + filtro normalizado sin tildes
{
  const totalCareers = UCT_CAREER_GROUPS.reduce(
    (sum, g) => sum + g.careers.length,
    0
  );
  assert.equal(totalCareers, 58);

  const infoMatches = filterUctCareers('informatica').map((c) => c.name);
  assert.equal(infoMatches.includes('Ingeniería Civil en Informática'), true);
  assert.equal(infoMatches.includes('Técnico Universitario en Informática'), true);
}

console.log('OK: device-telemetry.check.ts (7 checks)');
