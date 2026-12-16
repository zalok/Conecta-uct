export interface DeviceTelemetry {
  os?: string;
  browser?: string;
  userAgent?: string;
  platform?: string;
  platformVersion?: string;
  deviceModel?: string;
  orientation?: string;
  displayMode?: string;
  notificationPermission?: string;
  connectionEffectiveType?: string;
  theme?: string;
  prefersColorScheme?: string;
  language?: string;
  languages?: string[];
  timeZone?: string;
  appPath?: string;
  collectedAtIso?: string;
  isMobile?: boolean;
  pointerCoarse?: boolean;
  iosStandalone?: boolean;
  serviceWorkerActive?: boolean;
  online?: boolean;
  saveData?: boolean;
  prefersReducedMotion?: boolean;
  underlineLinks?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
  screenWidth?: number;
  screenHeight?: number;
  devicePixelRatio?: number;
  maxTouchPoints?: number;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  connectionDownlinkMbps?: number;
  connectionRttMs?: number;
  textScalePercent?: number;
  formDurationSeconds?: number;
}

export interface TelemetryDisplayRow {
  label: string;
  value: string;
}

interface NavigatorUADataLike {
  platform?: string;
  mobile?: boolean;
  getHighEntropyValues?: (
    hints: string[]
  ) => Promise<{
    model?: string;
    platform?: string;
    platformVersion?: string;
  }>;
}

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

type NavigatorExtended = Navigator & {
  userAgentData?: NavigatorUADataLike;
  connection?: NetworkInformationLike;
  deviceMemory?: number;
  standalone?: boolean;
};

export function parseUserAgentSummary(
  ua: string,
  maxTouchPoints = 0
): { os: string; browser: string } {
  let os = 'Desconocido';
  if (/iPhone|iPod/i.test(ua)) os = 'iOS';
  else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) {
    os = 'iPadOS';
  } else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/CrOS/i.test(ua)) os = 'ChromeOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Desconocido';
  if (/EdgA?|EdgiOS/i.test(ua)) browser = 'Edge';
  else if (/OPR|Opera/i.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/CriOS|Chrome/i.test(ua)) browser = 'Chrome';
  else if (/FxiOS|Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Safari/i.test(ua)) browser = 'Safari';

  return { os, browser };
}

function detectDisplayMode(iosStandalone: boolean): string {
  if (iosStandalone) return 'standalone';
  for (const mode of ['fullscreen', 'standalone', 'minimal-ui'] as const) {
    if (window.matchMedia(`(display-mode: ${mode})`).matches) {
      return mode;
    }
  }
  return 'browser';
}

export async function collectDeviceTelemetry(
  startedAtMs: number
): Promise<DeviceTelemetry> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {};
  }

  const nav = navigator as NavigatorExtended;
  const ua = nav.userAgent || '';
  const maxTouchPoints =
    typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0;
  const { os, browser } = parseUserAgentSummary(ua, maxTouchPoints);

  let platform = nav.userAgentData?.platform || nav.platform || undefined;
  let platformVersion: string | undefined;
  let deviceModel: string | undefined;

  if (nav.userAgentData?.getHighEntropyValues) {
    try {
      const entropy = await nav.userAgentData.getHighEntropyValues([
        'model',
        'platform',
        'platformVersion',
      ]);
      if (entropy.platform) platform = entropy.platform;
      if (entropy.platformVersion) platformVersion = entropy.platformVersion;
      if (entropy.model) deviceModel = entropy.model;
    } catch {
      // Navegador restringe Client Hints de alta entropía.
    }
  }

  const iosStandalone = Boolean(nav.standalone);
  const displayMode = detectDisplayMode(iosStandalone);
  const serviceWorkerActive = Boolean(
    'serviceWorker' in nav && nav.serviceWorker.controller
  );
  const notificationPermission =
    typeof Notification !== 'undefined'
      ? Notification.permission
      : 'unsupported';

  const conn = nav.connection;
  const root = document.documentElement;
  const rawScale = root.style.getPropertyValue('--uct-text-scale');
  const parsedScale = rawScale ? Number(rawScale) : 1;
  const textScalePercent = Number.isFinite(parsedScale)
    ? Math.round(parsedScale * 1000) / 10
    : 100;

  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }

  return {
    os,
    browser,
    userAgent: ua.slice(0, 512) || undefined,
    platform: platform ? platform.slice(0, 64) : undefined,
    platformVersion: platformVersion ? platformVersion.slice(0, 32) : undefined,
    deviceModel: deviceModel ? deviceModel.slice(0, 80) : undefined,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    screenWidth: window.screen?.width,
    screenHeight: window.screen?.height,
    devicePixelRatio: window.devicePixelRatio,
    orientation: window.screen?.orientation?.type,
    isMobile:
      nav.userAgentData?.mobile ?? /Mobi|Android|iPhone|iPad|iPod/i.test(ua),
    pointerCoarse: window.matchMedia('(pointer: coarse)').matches,
    maxTouchPoints,
    displayMode,
    iosStandalone,
    serviceWorkerActive,
    notificationPermission,
    online: nav.onLine,
    ...(conn?.effectiveType
      ? { connectionEffectiveType: conn.effectiveType }
      : {}),
    ...(typeof conn?.downlink === 'number' && Number.isFinite(conn.downlink)
      ? { connectionDownlinkMbps: conn.downlink }
      : {}),
    ...(typeof conn?.rtt === 'number' && Number.isFinite(conn.rtt)
      ? { connectionRttMs: conn.rtt }
      : {}),
    ...(typeof conn?.saveData === 'boolean'
      ? { saveData: conn.saveData }
      : {}),
    ...(typeof nav.hardwareConcurrency === 'number' &&
    Number.isFinite(nav.hardwareConcurrency)
      ? { hardwareConcurrency: nav.hardwareConcurrency }
      : {}),
    ...(typeof nav.deviceMemory === 'number' &&
    Number.isFinite(nav.deviceMemory)
      ? { deviceMemoryGb: nav.deviceMemory }
      : {}),
    theme: root.classList.contains('dark') ? 'dark' : 'light',
    prefersColorScheme: window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light',
    textScalePercent,
    prefersReducedMotion:
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      root.hasAttribute('data-reduce-motion'),
    underlineLinks: root.hasAttribute('data-underline-links'),
    language: nav.language || undefined,
    languages: Array.from(nav.languages ?? []).slice(0, 5),
    timeZone,
    formDurationSeconds: Math.max(
      0,
      Math.round((Date.now() - startedAtMs) / 1000)
    ),
    appPath: window.location.pathname,
    collectedAtIso: new Date().toISOString(),
  };
}

export function formatTelemetryRows(
  info: DeviceTelemetry
): TelemetryDisplayRow[] {
  const rows: TelemetryDisplayRow[] = [];

  if (info.os || info.browser) {
    const version = info.platformVersion ? ` ${info.platformVersion}` : '';
    rows.push({
      label: 'Sistema y navegador',
      value: `${info.os ?? 'Desconocido'}${version} · ${info.browser ?? 'Desconocido'}`,
    });
  }

  if (info.deviceModel) {
    rows.push({ label: 'Modelo detectado', value: info.deviceModel });
  }

  if (info.viewportWidth && info.viewportHeight) {
    const screenStr =
      info.screenWidth && info.screenHeight
        ? ` (pantalla ${info.screenWidth}×${info.screenHeight}, @${info.devicePixelRatio ?? 1}x)`
        : '';
    rows.push({
      label: 'Ventana',
      value: `${info.viewportWidth}×${info.viewportHeight} px${screenStr}`,
    });
  }

  if (info.displayMode) {
    const modeLabel =
      info.displayMode === 'standalone'
        ? 'PWA instalada (standalone)'
        : `Navegador (${info.displayMode})`;
    const swLabel = info.serviceWorkerActive ? 'SW activo' : 'Sin SW';
    rows.push({ label: 'Modo app', value: `${modeLabel} · ${swLabel}` });
  }

  if (typeof info.online === 'boolean') {
    const netParts = [info.online ? 'En línea' : 'Sin conexión'];
    if (info.connectionEffectiveType) {
      netParts.push(info.connectionEffectiveType.toUpperCase());
    }
    if (typeof info.connectionDownlinkMbps === 'number') {
      netParts.push(`${info.connectionDownlinkMbps} Mbps`);
    }
    if (typeof info.connectionRttMs === 'number') {
      netParts.push(`${info.connectionRttMs} ms`);
    }
    rows.push({ label: 'Red', value: netParts.join(' · ') });
  }

  const hwParts: string[] = [];
  if (typeof info.hardwareConcurrency === 'number') {
    hwParts.push(`${info.hardwareConcurrency} núcleos`);
  }
  if (typeof info.deviceMemoryGb === 'number') {
    hwParts.push(`${info.deviceMemoryGb} GB RAM aprox.`);
  }
  if (typeof info.maxTouchPoints === 'number') {
    hwParts.push(info.maxTouchPoints > 0 ? 'Táctil' : 'Sin pantalla táctil');
  }
  if (hwParts.length > 0) {
    rows.push({ label: 'Equipo', value: hwParts.join(' · ') });
  }

  const a11yParts: string[] = [];
  if (info.theme) {
    a11yParts.push(`Tema ${info.theme === 'dark' ? 'oscuro' : 'claro'}`);
  }
  if (typeof info.textScalePercent === 'number') {
    a11yParts.push(`Texto ${info.textScalePercent}%`);
  }
  if (info.prefersReducedMotion) a11yParts.push('Movimiento reducido');
  if (info.underlineLinks) a11yParts.push('Enlaces subrayados');
  if (a11yParts.length > 0) {
    rows.push({ label: 'Preferencias UCT', value: a11yParts.join(' · ') });
  }

  if (info.language || info.timeZone) {
    rows.push({
      label: 'Idioma y zona',
      value: [info.language, info.timeZone].filter(Boolean).join(' · '),
    });
  }

  return rows;
}
