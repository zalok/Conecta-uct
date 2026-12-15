export const VALIDATION_FORM_VERSION = 'v2-iso-seq-sus-ueqs-tam' as const;

export const PARTICIPANT_ROLES = ['estudiante', 'docente', 'evaluador'] as const;
export type ParticipantRole = (typeof PARTICIPANT_ROLES)[number];

export const MOBILE_PORTAL_FREQUENCIES = [
  'diario',
  'semanal',
  'ocasional',
  'nunca',
] as const;
export type MobilePortalFrequency = (typeof MOBILE_PORTAL_FREQUENCIES)[number];

export const VALIDATION_TASK_IDS = [
  'horarios',
  'campus',
  'malla',
  'notas',
  'atencion',
] as const;
export type ValidationTaskId = (typeof VALIDATION_TASK_IDS)[number];

export const TASK_STATUSES = [
  'completada',
  'con_dificultad',
  'no_completada',
  'no_probada',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type SusGrade =
  | 'Excelente'
  | 'Bueno'
  | 'Sobre promedio'
  | 'Aceptable marginal'
  | 'Deficiente';

export interface TaskEvaluation {
  status: TaskStatus;
  seq: number | null;
}

export type TaskEvaluationsMap = Record<ValidationTaskId, TaskEvaluation>;

export type SusItems = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export type UeqItems = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export type TamBiItems = readonly [number, number];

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

export interface SusMetrics {
  score: number;
  usability: number;
  learnability: number;
  grade: SusGrade;
}

export interface UeqShortMetrics {
  pragmatic: number;
  hedonic: number;
  overall: number;
}

export interface TaskMetrics {
  tasksAttemptedCount: number;
  tasksCompletedCount: number;
  taskCompletionRate: number;
  seqMean: number;
}

export interface ParsedValidationFeedback {
  formVersion: typeof VALIDATION_FORM_VERSION;
  consentAccepted: true;
  participantFirstName: string;
  participantLastName: string;
  participantRut: string;
  participantCareer: string | null;
  participantRole: ParticipantRole;
  mobilePortalFrequency: MobilePortalFrequency;
  deviceLabel: string | null;
  tasks: TaskEvaluationsMap;
  susItems: SusItems;
  ueqItems: UeqItems;
  tamBiItems: TamBiItems;
  workedWell: string | null;
  issuesFound: string | null;
  suggestions: string | null;
  deviceInfo: ValidationDeviceInfo;
  formDurationSeconds: number | null;
  scores: {
    sus: SusMetrics;
    ueq: UeqShortMetrics;
    tasks: TaskMetrics;
    tamBiMean: number;
  };
}

const VALID_ROLES = new Set<string>(PARTICIPANT_ROLES);
const VALID_FREQUENCIES = new Set<string>(MOBILE_PORTAL_FREQUENCIES);
const VALID_TASK_STATUSES = new Set<string>(TASK_STATUSES);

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

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseIntInRange(
  value: unknown,
  min: number,
  max: number,
  field: string
): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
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

function parseRequiredName(
  value: unknown,
  field: string
): string {
  if (typeof value !== 'string') {
    throw new TypeError(`Invalid ${field}`);
  }
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 60) {
    throw new TypeError(`Invalid ${field}`);
  }
  return trimmed;
}

export function computeChileanRutDv(bodyDigits: string): string {
  let sum = 0;
  let multiplier = 2;
  for (let i = bodyDigits.length - 1; i >= 0; i -= 1) {
    sum += Number(bodyDigits[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }
  const remainder = 11 - (sum % 11);
  if (remainder === 11) return '0';
  if (remainder === 10) return 'K';
  return String(remainder);
}

export function normalizeAndValidateChileanRut(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new TypeError('Invalid participantRut');
  }
  const cleaned = raw.replace(/[.\-\s]/g, '').toUpperCase();
  const match = cleaned.match(/^(\d{6,8})([\dK])$/);
  if (!match) {
    throw new TypeError('Invalid participantRut');
  }

  const [, body, dv] = match;
  if (Number(body) < 100_000) {
    throw new TypeError('Invalid participantRut');
  }
  if (dv !== computeChileanRutDv(body)) {
    throw new TypeError('Invalid participantRut');
  }

  const dotted = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${dotted}-${dv}`;
}

function parseIntTuple(
  value: unknown,
  expectedLength: number,
  min: number,
  max: number,
  field: string
): number[] {
  if (!Array.isArray(value) || value.length !== expectedLength) {
    throw new TypeError(`Invalid ${field}`);
  }
  return value.map((item, idx) =>
    parseIntInRange(item, min, max, `${field}[${idx}]`)
  );
}

/**
 * Calcula puntaje SUS global (Brooke, 1996), subescalas Usabilidad/Aprendibilidad
 * (Lewis & Sauro, 2009) y adjetivo Bangor, Kortum & Miller (2009).
 */
export function computeSusMetrics(items: SusItems): SusMetrics {
  const contributions = items.map((val, idx) =>
    idx % 2 === 0 ? val - 1 : 5 - val
  );

  const total = contributions.reduce((acc, n) => acc + n, 0);
  const score = round2(total * 2.5);

  const usabilitySum =
    contributions[0] +
    contributions[1] +
    contributions[2] +
    contributions[4] +
    contributions[5] +
    contributions[6] +
    contributions[7] +
    contributions[8];
  const learnabilitySum = contributions[3] + contributions[9];

  const usability = round2(usabilitySum * 3.125);
  const learnability = round2(learnabilitySum * 12.5);

  const grade: SusGrade =
    score >= 85
      ? 'Excelente'
      : score >= 73
        ? 'Bueno'
        : score >= 68
          ? 'Sobre promedio'
          : score >= 51
            ? 'Aceptable marginal'
            : 'Deficiente';

  return { score, usability, learnability, grade };
}

/**
 * Calcula Calidad Pragmática, Hedónica y Global UEQ-S en escala [-3, +3]
 * a partir de las respuestas crudas [1..7] compatibles con ueq-online.org.
 */
export function computeUeqShortMetrics(items: UeqItems): UeqShortMetrics {
  const centered = items.map((val) => val - 4);
  const pragmatic = round2(
    (centered[0] + centered[1] + centered[2] + centered[3]) / 4
  );
  const hedonic = round2(
    (centered[4] + centered[5] + centered[6] + centered[7]) / 4
  );
  const overall = round2(centered.reduce((acc, n) => acc + n, 0) / 8);

  return { pragmatic, hedonic, overall };
}

/**
 * Calcula tasa de completitud (ISO 9241-11) y promedio SEQ (Sauro & Dumas, 2009).
 */
export function computeTaskMetrics(tasks: TaskEvaluationsMap): TaskMetrics {
  const attempted = VALIDATION_TASK_IDS.filter(
    (id) => tasks[id].status !== 'no_probada'
  );
  if (attempted.length === 0) {
    throw new TypeError('At least one attempted task is required');
  }

  const completed = attempted.filter(
    (id) =>
      tasks[id].status === 'completada' || tasks[id].status === 'con_dificultad'
  );
  const seqTotal = attempted.reduce(
    (acc, id) => acc + (tasks[id].seq ?? 0),
    0
  );

  return {
    tasksAttemptedCount: attempted.length,
    tasksCompletedCount: completed.length,
    taskCompletionRate: round2((completed.length / attempted.length) * 100),
    seqMean: round2(seqTotal / attempted.length),
  };
}

export function computeTamBiMean(items: TamBiItems): number {
  return round2((items[0] + items[1]) / 2);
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
): ParsedValidationFeedback {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid payload');
  }

  if (raw.consentAccepted !== true) {
    throw new TypeError('Consent required');
  }

  const participantFirstName = parseRequiredName(
    raw.participantFirstName,
    'participantFirstName'
  );
  const participantLastName = parseRequiredName(
    raw.participantLastName,
    'participantLastName'
  );
  const participantRut = normalizeAndValidateChileanRut(raw.participantRut);
  const participantCareer = parseOptionalText(
    raw.participantCareer,
    120,
    'participantCareer'
  );
  if (participantCareer !== null && participantCareer.length < 2) {
    throw new TypeError('Invalid participantCareer');
  }

  const participantRole = raw.participantRole;
  if (typeof participantRole !== 'string' || !VALID_ROLES.has(participantRole)) {
    throw new TypeError('Invalid participantRole');
  }

  const mobilePortalFrequency = raw.mobilePortalFrequency;
  if (
    typeof mobilePortalFrequency !== 'string' ||
    !VALID_FREQUENCIES.has(mobilePortalFrequency)
  ) {
    throw new TypeError('Invalid mobilePortalFrequency');
  }

  if (!isPlainObject(raw.tasks)) {
    throw new TypeError('Invalid tasks');
  }

  const tasks = {} as TaskEvaluationsMap;
  for (const taskId of VALIDATION_TASK_IDS) {
    const entry = raw.tasks[taskId];
    if (!isPlainObject(entry)) {
      throw new TypeError(`Invalid task ${taskId}`);
    }
    const status = entry.status;
    if (typeof status !== 'string' || !VALID_TASK_STATUSES.has(status)) {
      throw new TypeError(`Invalid status for ${taskId}`);
    }
    if (status === 'no_probada') {
      tasks[taskId] = { status: 'no_probada', seq: null };
    } else {
      const seq = parseIntInRange(entry.seq, 1, 7, `tasks.${taskId}.seq`);
      tasks[taskId] = { status: status as TaskStatus, seq };
    }
  }

  const taskMetrics = computeTaskMetrics(tasks);
  const susItems = parseIntTuple(raw.susItems, 10, 1, 5, 'susItems') as unknown as SusItems;
  const ueqItems = parseIntTuple(raw.ueqItems, 8, 1, 7, 'ueqItems') as unknown as UeqItems;
  const tamBiItems = parseIntTuple(raw.tamBiItems, 2, 1, 5, 'tamBiItems') as unknown as TamBiItems;

  const deviceInfo = sanitizeDeviceInfo(raw.deviceInfo);
  const formDurationSeconds =
    typeof deviceInfo.formDurationSeconds === 'number'
      ? Math.round(deviceInfo.formDurationSeconds)
      : null;

  return {
    formVersion: VALIDATION_FORM_VERSION,
    consentAccepted: true,
    participantFirstName,
    participantLastName,
    participantRut,
    participantCareer,
    participantRole: participantRole as ParticipantRole,
    mobilePortalFrequency: mobilePortalFrequency as MobilePortalFrequency,
    deviceLabel: parseOptionalText(raw.deviceLabel, 80, 'deviceLabel'),
    tasks,
    susItems,
    ueqItems,
    tamBiItems,
    workedWell: parseOptionalText(raw.workedWell, 1000, 'workedWell'),
    issuesFound: parseOptionalText(raw.issuesFound, 1000, 'issuesFound'),
    suggestions: parseOptionalText(raw.suggestions, 1000, 'suggestions'),
    deviceInfo,
    formDurationSeconds,
    scores: {
      sus: computeSusMetrics(susItems),
      ueq: computeUeqShortMetrics(ueqItems),
      tasks: taskMetrics,
      tamBiMean: computeTamBiMean(tamBiItems),
    },
  };
}
