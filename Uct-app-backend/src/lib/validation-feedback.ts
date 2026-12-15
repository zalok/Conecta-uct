export const PARTICIPANT_ROLES = ['estudiante', 'docente', 'evaluador'] as const;
export type ParticipantRole = (typeof PARTICIPANT_ROLES)[number];

export const TESTED_MODULES = [
  'inicio',
  'horarios',
  'notas',
  'malla',
  'campus',
  'atencion',
  'perfil',
  'configuracion_pwa',
] as const;
export type TestedModule = (typeof TESTED_MODULES)[number];

export const WOULD_USE_OPTIONS = ['si', 'tal_vez', 'no'] as const;
export type WouldUseOption = (typeof WOULD_USE_OPTIONS)[number];

export interface ValidationDeviceInfo {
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

export interface ValidationFeedbackInput {
  participantRole: ParticipantRole;
  deviceLabel: string | null;
  testedModules: TestedModule[];
  overallRating: number;
  usabilityRating: number;
  visualClarityRating: number;
  performanceRating: number;
  usefulnessRating: number;
  wouldUse: WouldUseOption;
  workedWell: string | null;
  issuesFound: string | null;
  suggestions: string | null;
  deviceInfo: ValidationDeviceInfo;
}

const VALID_ROLES = new Set<string>(PARTICIPANT_ROLES);
const VALID_MODULES = new Set<string>(TESTED_MODULES);
const VALID_WOULD_USE = new Set<string>(WOULD_USE_OPTIONS);

const DEVICE_STRING_LIMITS: ReadonlyArray<
  [keyof ValidationDeviceInfo, number]
> = [
  ['os', 64],
  ['browser', 64],
  ['userAgent', 512],
  ['platform', 64],
  ['platformVersion', 32],
  ['deviceModel', 80],
  ['orientation', 32],
  ['displayMode', 24],
  ['notificationPermission', 24],
  ['connectionEffectiveType', 24],
  ['theme', 16],
  ['prefersColorScheme', 16],
  ['language', 32],
  ['timeZone', 64],
  ['appPath', 128],
  ['collectedAtIso', 40],
];

const DEVICE_BOOLEAN_KEYS: ReadonlyArray<keyof ValidationDeviceInfo> = [
  'isMobile',
  'pointerCoarse',
  'iosStandalone',
  'serviceWorkerActive',
  'online',
  'saveData',
  'prefersReducedMotion',
  'underlineLinks',
];

const DEVICE_NUMBER_BOUNDS: ReadonlyArray<
  [keyof ValidationDeviceInfo, number, number]
> = [
  ['viewportWidth', 0, 20_000],
  ['viewportHeight', 0, 20_000],
  ['screenWidth', 0, 20_000],
  ['screenHeight', 0, 20_000],
  ['devicePixelRatio', 0.25, 16],
  ['maxTouchPoints', 0, 64],
  ['hardwareConcurrency', 1, 256],
  ['deviceMemoryGb', 0.25, 1024],
  ['connectionDownlinkMbps', 0, 10_000],
  ['connectionRttMs', 0, 60_000],
  ['textScalePercent', 50, 300],
  ['formDurationSeconds', 0, 86_400],
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseRating(value: unknown, field: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    throw new TypeError(`Invalid ${field}`);
  }
  return value;
}

function parseOptionalText(
  value: unknown,
  maxLength: number,
  field: string
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new TypeError(`Invalid ${field}`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    throw new TypeError(`Invalid ${field}`);
  }
  return trimmed;
}

export function sanitizeDeviceInfo(raw: unknown): ValidationDeviceInfo {
  if (raw === undefined) return {};
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid deviceInfo');
  }

  const sanitized: Record<string, unknown> = {};

  for (const [key, maxLength] of DEVICE_STRING_LIMITS) {
    const val = raw[key];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed && trimmed.length <= maxLength) {
        sanitized[key] = trimmed;
      }
    }
  }

  if (Array.isArray(raw.languages)) {
    const langs = raw.languages
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => item.length > 0 && item.length <= 32)
      .slice(0, 5);
    if (langs.length > 0) {
      sanitized.languages = langs;
    }
  }

  for (const key of DEVICE_BOOLEAN_KEYS) {
    const val = raw[key];
    if (typeof val === 'boolean') {
      sanitized[key] = val;
    }
  }

  for (const [key, min, max] of DEVICE_NUMBER_BOUNDS) {
    const val = raw[key];
    if (
      typeof val === 'number' &&
      Number.isFinite(val) &&
      val >= min &&
      val <= max
    ) {
      sanitized[key] = val;
    }
  }

  return sanitized as ValidationDeviceInfo;
}

export function parseValidationFeedbackInput(
  raw: unknown
): ValidationFeedbackInput {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid payload');
  }

  const participantRole = raw.participantRole;
  if (typeof participantRole !== 'string' || !VALID_ROLES.has(participantRole)) {
    throw new TypeError('Invalid participantRole');
  }

  const wouldUse = raw.wouldUse;
  if (typeof wouldUse !== 'string' || !VALID_WOULD_USE.has(wouldUse)) {
    throw new TypeError('Invalid wouldUse');
  }

  if (!Array.isArray(raw.testedModules) || raw.testedModules.length === 0) {
    throw new TypeError('Invalid testedModules');
  }

  const uniqueModules = new Set<TestedModule>();
  for (const item of raw.testedModules) {
    if (typeof item !== 'string' || !VALID_MODULES.has(item)) {
      throw new TypeError('Invalid testedModules');
    }
    uniqueModules.add(item as TestedModule);
  }

  if (uniqueModules.size === 0 || uniqueModules.size > TESTED_MODULES.length) {
    throw new TypeError('Invalid testedModules');
  }

  return {
    participantRole: participantRole as ParticipantRole,
    deviceLabel: parseOptionalText(raw.deviceLabel, 80, 'deviceLabel'),
    testedModules: Array.from(uniqueModules),
    overallRating: parseRating(raw.overallRating, 'overallRating'),
    usabilityRating: parseRating(raw.usabilityRating, 'usabilityRating'),
    visualClarityRating: parseRating(
      raw.visualClarityRating,
      'visualClarityRating'
    ),
    performanceRating: parseRating(raw.performanceRating, 'performanceRating'),
    usefulnessRating: parseRating(raw.usefulnessRating, 'usefulnessRating'),
    wouldUse: wouldUse as WouldUseOption,
    workedWell: parseOptionalText(raw.workedWell, 1000, 'workedWell'),
    issuesFound: parseOptionalText(raw.issuesFound, 1000, 'issuesFound'),
    suggestions: parseOptionalText(raw.suggestions, 1000, 'suggestions'),
    deviceInfo: sanitizeDeviceInfo(raw.deviceInfo),
  };
}
