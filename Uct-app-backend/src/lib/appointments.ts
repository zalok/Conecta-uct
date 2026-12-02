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

const TERMINAL_STATUSES = new Set<AppointmentStatus>([
  'cancelled',
  'completed',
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

  return {
    docenteId,
    slotKey,
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
    modality,
    location,
    buildingId: normalizeBuildingId(raw.buildingId),
    reason,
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
