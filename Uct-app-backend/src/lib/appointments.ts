export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'rescheduled'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'expired';

export type AppointmentActor = 'student' | 'teacher' | 'system';

export type AppointmentSource =
  | 'student_ui'
  | 'google_rsvp'
  | 'google_slots'
  | 'clock';

export interface AppointmentRow {
  id: string;
  student_number: string;
  docente_id: string;
  slot_key: string;
  starts_at: string;
  ends_at: string;
  modality: 'Presencial' | 'Virtual';
  location: string;
  building_id: string | null;
  reason: string;
  status: AppointmentStatus;
  google_event_id: string | null;
  google_synced: boolean;
  google_calendar_sync_url: string | null;
  last_synced_at: string | null;
  created_at: string;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  updated_at: string;
}

export interface AppointmentEventRow {
  id: number;
  appointment_id: string;
  from_status: AppointmentStatus | null;
  to_status: AppointmentStatus;
  actor_type: AppointmentActor;
  source: AppointmentSource;
  note: string | null;
  metadata: Record<string, unknown>;
  occurred_at: string;
}

export interface DocenteMetaRow {
  id: string;
  nombre: string;
  cargo: string;
  unidad_academica: string;
  email: string;
  ubicacion: string;
  building_id: string | null;
  google_calendar_url: string | null;
}

export interface AppointmentEventDto {
  id: number;
  fromStatus: AppointmentStatus | null;
  toStatus: AppointmentStatus;
  actorType: AppointmentActor;
  source: AppointmentSource;
  note: string | null;
  occurredAt: string;
}

export interface AppointmentDto {
  id: string;
  docenteId: string;
  docenteNombre: string;
  docenteCargo: 'Profesor' | 'Jefatura de Carrera';
  unidadAcademica: string;
  docenteEmail: string;
  slotKey: string;
  startsAt: string;
  endsAt: string;
  modality: 'Presencial' | 'Virtual';
  location: string;
  buildingId: string | null;
  reason: string;
  status: AppointmentStatus;
  googleEventId: string | null;
  googleSynced: boolean;
  googleCalendarSyncUrl: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  events: AppointmentEventDto[];
}

export interface OccupiedSlotDto {
  docenteId: string;
  slotKey: string;
  startsAt: string;
}

export interface CreateAppointmentInput {
  docenteId: string;
  slotKey: string;
  startsAt: string;
  endsAt: string;
  modality: 'Presencial' | 'Virtual';
  location: string;
  buildingId: string | null;
  reason: string;
  googleEventId: string | null;
  googleCalendarSyncUrl: string | null;
}

export interface ReconcileAppointmentInput {
  toStatus: Exclude<AppointmentStatus, 'cancelled'>;
  googleSynced: boolean;
  source: Exclude<AppointmentSource, 'student_ui'>;
  note: string | null;
  metadata: Record<string, unknown>;
}

export class AppointmentConflictError extends Error {
  constructor() {
    super('Active appointment conflict');
  }
}

const VALID_STATUSES = new Set<AppointmentStatus>([
  'pending',
  'confirmed',
  'rescheduled',
  'completed',
  'declined',
  'cancelled',
  'expired',
]);

const RECONCILE_STATUSES = new Set<Exclude<AppointmentStatus, 'cancelled'>>([
  'pending',
  'confirmed',
  'rescheduled',
  'declined',
  'completed',
  'expired',
]);

const RECONCILE_SOURCES = new Set<Exclude<AppointmentSource, 'student_ui'>>([
  'google_rsvp',
  'google_slots',
  'clock',
]);

const TERMINAL_STATUSES = new Set<AppointmentStatus>([
  'cancelled',
  'completed',
  'declined',
  'expired',
]);

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function normalizeBuildingId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toUpperCase();
  return /^(CJP|CRC)[0-9]{2}$/.test(trimmed) ? trimmed : null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function parseCreateAppointmentInput(raw: unknown): CreateAppointmentInput {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid payload');
  }

  const docenteId = typeof raw.docenteId === 'string' ? raw.docenteId.trim() : '';
  const slotKey = typeof raw.slotKey === 'string' ? raw.slotKey.trim() : '';
  const location = typeof raw.location === 'string' ? raw.location.trim() : '';
  const reason = typeof raw.reason === 'string' ? raw.reason.trim() : '';
  const modality = raw.modality;

  if (!docenteId || docenteId.length > 64) {
    throw new TypeError('Invalid docenteId');
  }
  if (!slotKey || slotKey.length > 128) {
    throw new TypeError('Invalid slotKey');
  }
  if (modality !== 'Presencial' && modality !== 'Virtual') {
    throw new TypeError('Invalid modality');
  }
  if (!location || location.length > 200) {
    throw new TypeError('Invalid location');
  }
  if (reason.length < 8 || reason.length > 200) {
    throw new TypeError('Invalid reason');
  }

  const startMs =
    typeof raw.startsAt === 'string' ? Date.parse(raw.startsAt) : Number.NaN;
  const endMs =
    typeof raw.endsAt === 'string' ? Date.parse(raw.endsAt) : Number.NaN;
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new TypeError('Invalid time window');
  }

  let googleEventId: string | null = null;
  if (raw.googleEventId !== undefined && raw.googleEventId !== null) {
    if (typeof raw.googleEventId !== 'string') {
      throw new TypeError('Invalid googleEventId');
    }
    const trimmedEventId = raw.googleEventId.trim();
    if (trimmedEventId.length > 256) {
      throw new TypeError('Invalid googleEventId');
    }
    googleEventId = trimmedEventId || null;
  }

  let googleCalendarSyncUrl: string | null = null;
  if (
    raw.googleCalendarSyncUrl !== undefined &&
    raw.googleCalendarSyncUrl !== null &&
    raw.googleCalendarSyncUrl !== ''
  ) {
    if (
      typeof raw.googleCalendarSyncUrl !== 'string' ||
      raw.googleCalendarSyncUrl.length > 2048 ||
      !raw.googleCalendarSyncUrl.startsWith('https://calendar.google.com/')
    ) {
      throw new TypeError('Invalid googleCalendarSyncUrl');
    }
    googleCalendarSyncUrl = raw.googleCalendarSyncUrl;
  }

  return {
    docenteId,
    slotKey,
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
    modality,
    location,
    buildingId: normalizeBuildingId(raw.buildingId),
    reason,
    googleEventId,
    googleCalendarSyncUrl,
  };
}

export function parseReconcileAppointmentInput(
  raw: unknown
): ReconcileAppointmentInput {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid payload');
  }

  const toStatus = raw.toStatus;
  if (
    typeof toStatus !== 'string' ||
    !RECONCILE_STATUSES.has(toStatus as Exclude<AppointmentStatus, 'cancelled'>)
  ) {
    throw new TypeError('Invalid toStatus');
  }

  const source = raw.source;
  if (
    typeof source !== 'string' ||
    !RECONCILE_SOURCES.has(source as Exclude<AppointmentSource, 'student_ui'>)
  ) {
    throw new TypeError('Invalid source');
  }

  if (raw.googleSynced !== undefined && typeof raw.googleSynced !== 'boolean') {
    throw new TypeError('Invalid googleSynced');
  }
  const googleSynced =
    typeof raw.googleSynced === 'boolean'
      ? raw.googleSynced
      : toStatus === 'confirmed';

  let note: string | null = null;
  if (raw.note !== undefined && raw.note !== null) {
    if (typeof raw.note !== 'string' || raw.note.trim().length > 200) {
      throw new TypeError('Invalid note');
    }
    note = raw.note.trim() || null;
  }

  let metadata: Record<string, unknown> = {};
  if (raw.metadata !== undefined) {
    if (!isPlainObject(raw.metadata) || Object.keys(raw.metadata).length > 20) {
      throw new TypeError('Invalid metadata');
    }
    metadata = raw.metadata;
  }

  return {
    toStatus: toStatus as Exclude<AppointmentStatus, 'cancelled'>,
    googleSynced,
    source: source as Exclude<AppointmentSource, 'student_ui'>,
    note,
    metadata,
  };
}

export function resolveClockTransition(
  row: Pick<AppointmentRow, 'status' | 'ends_at'>,
  nowMs: number
): {
  toStatus: 'completed' | 'expired';
  completedAt: string | null;
  note: string;
} | null {
  const endMs = Date.parse(row.ends_at);
  if (!Number.isFinite(endMs) || endMs >= nowMs) {
    return null;
  }

  if (row.status === 'confirmed' || row.status === 'rescheduled') {
    return {
      toStatus: 'completed',
      completedAt: row.ends_at,
      note: 'Bloque horario concluido',
    };
  }

  if (row.status === 'pending') {
    return {
      toStatus: 'expired',
      completedAt: null,
      note: 'Bloque vencido sin respuesta docente',
    };
  }

  return null;
}

export function canTransitionStatus(
  from: AppointmentStatus,
  to: AppointmentStatus
): boolean {
  if (!VALID_STATUSES.has(from) || !VALID_STATUSES.has(to)) {
    return false;
  }
  if (TERMINAL_STATUSES.has(from)) {
    return false;
  }
  return from !== to;
}

export function toAppointmentDto(
  row: AppointmentRow,
  events: readonly AppointmentEventRow[],
  docentesById: ReadonlyMap<string, DocenteMetaRow>
): AppointmentDto {
  const docente = docentesById.get(row.docente_id);
  const cargo =
    docente?.cargo === 'Jefatura de Carrera' ? 'Jefatura de Carrera' : 'Profesor';

  return {
    id: row.id,
    docenteId: row.docente_id,
    docenteNombre: docente?.nombre ?? 'Docente UCT',
    docenteCargo: cargo,
    unidadAcademica: docente?.unidad_academica ?? 'Universidad Católica de Temuco',
    docenteEmail: docente?.email ?? '',
    slotKey: row.slot_key,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    modality: row.modality,
    location: row.location,
    buildingId: row.building_id ?? normalizeBuildingId(docente?.building_id),
    reason: row.reason,
    status: row.status,
    googleEventId: row.google_event_id,
    googleSynced: row.google_synced,
    googleCalendarSyncUrl: row.google_calendar_sync_url,
    lastSyncedAt: row.last_synced_at,
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    events: events.map((event) => ({
      id: event.id,
      fromStatus: event.from_status,
      toStatus: event.to_status,
      actorType: event.actor_type,
      source: event.source,
      note: event.note,
      occurredAt: event.occurred_at,
    })),
  };
}

export async function readBoundedJson(
  request: Request,
  maxBytes = 16_384
): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    throw new TypeError('Expected JSON content-type');
  }
  const reader = request.body?.getReader();
  if (!reader) {
    throw new TypeError('Missing body');
  }
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) {
        await reader.cancel();
        throw new TypeError('Payload too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export interface GoogleBookCreateInput {
  unixTimestamp: number;
  durationMinutes: number;
  docenteNombre: string;
  docenteEmail: string;
  ubicacion: string;
  motivo: string;
}

function optionalTrimmedString(
  value: unknown,
  fallback: string,
  maxLength: number,
  field: string
): string {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') {
    throw new TypeError(`Invalid ${field}`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new TypeError(`Invalid ${field}`);
  }
  return trimmed || fallback;
}

export function parseGoogleBookCreateInput(raw: unknown): GoogleBookCreateInput {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid payload');
  }

  const unixTimestamp = raw.unixTimestamp;
  if (
    typeof unixTimestamp !== 'number' ||
    !Number.isFinite(unixTimestamp) ||
    !Number.isInteger(unixTimestamp) ||
    unixTimestamp <= 1_000_000_000
  ) {
    throw new TypeError('Invalid unixTimestamp');
  }

  const durationMinutes =
    raw.durationMinutes === undefined ? 30 : raw.durationMinutes;
  if (
    typeof durationMinutes !== 'number' ||
    !Number.isFinite(durationMinutes) ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 5 ||
    durationMinutes > 240
  ) {
    throw new TypeError('Invalid durationMinutes');
  }

  return {
    unixTimestamp,
    durationMinutes,
    docenteNombre: optionalTrimmedString(
      raw.docenteNombre,
      'Docente UCT',
      120,
      'docenteNombre'
    ),
    docenteEmail: optionalTrimmedString(
      raw.docenteEmail,
      '',
      160,
      'docenteEmail'
    ),
    ubicacion: optionalTrimmedString(
      raw.ubicacion,
      'Oficina Docente',
      200,
      'ubicacion'
    ),
    motivo: optionalTrimmedString(
      raw.motivo,
      'Consulta académica',
      200,
      'motivo'
    ),
  };
}

export function parseGoogleEventId(value: unknown): string {
  if (typeof value !== 'string') {
    throw new TypeError('Invalid googleEventId');
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 256) {
    throw new TypeError('Invalid googleEventId');
  }
  return trimmed;
}

// ponytail: registro en memoria de 2 min para rollback 409 antes del INSERT en DB; mover a store compartido si hay múltiples instancias.
const RECENT_GOOGLE_EVENT_TTL_MS = 2 * 60 * 1000;
const recentOwnedGoogleEvents = new Map<
  string,
  { accountId: string; expiresAt: number }
>();

function pruneRecentOwnedGoogleEvents(nowMs: number) {
  for (const [eventId, entry] of recentOwnedGoogleEvents) {
    if (entry.expiresAt <= nowMs) {
      recentOwnedGoogleEvents.delete(eventId);
    }
  }
}

export function rememberOwnedGoogleEvent(
  accountId: string,
  eventId: string,
  nowMs = Date.now()
) {
  pruneRecentOwnedGoogleEvents(nowMs);
  if (recentOwnedGoogleEvents.size >= 500) {
    const oldestKey = recentOwnedGoogleEvents.keys().next().value;
    if (oldestKey) recentOwnedGoogleEvents.delete(oldestKey);
  }
  recentOwnedGoogleEvents.set(eventId, {
    accountId,
    expiresAt: nowMs + RECENT_GOOGLE_EVENT_TTL_MS,
  });
}

export function hasRecentOwnedGoogleEvent(
  accountId: string,
  eventId: string,
  nowMs = Date.now()
): boolean {
  pruneRecentOwnedGoogleEvents(nowMs);
  const entry = recentOwnedGoogleEvents.get(eventId);
  return Boolean(
    entry && entry.accountId === accountId && entry.expiresAt > nowMs
  );
}

export function forgetOwnedGoogleEvent(eventId: string) {
  recentOwnedGoogleEvents.delete(eventId);
}
