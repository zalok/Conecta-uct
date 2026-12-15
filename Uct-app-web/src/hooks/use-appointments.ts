"use client";

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useOptionalSession } from '@/components/app/session-provider';
import type {
  AppointmentCanonicalStatus,
  EstadoSolicitud,
  EventoTrazaSolicitud,
  ModalidadAtencion,
  SolicitudAtencion,
} from '@/types/atencion';

export interface OccupiedSlot {
  docenteId: string;
  slotKey: string;
  startsAt: string;
}

interface AppointmentDto {
  id: string;
  docenteId: string;
  docenteNombre: string;
  docenteCargo: 'Profesor' | 'Jefatura de Carrera';
  unidadAcademica: string;
  docenteEmail: string;
  slotKey: string;
  startsAt: string;
  endsAt: string;
  modality: ModalidadAtencion;
  location: string;
  buildingId: string | null;
  reason: string;
  status: AppointmentCanonicalStatus;
  googleEventId: string | null;
  googleSynced: boolean;
  googleCalendarSyncUrl: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  events: EventoTrazaSolicitud[];
}

export interface CreateAppointmentPayload {
  docenteId: string;
  slotKey: string;
  startsAt: string;
  endsAt: string;
  modality: ModalidadAtencion;
  location: string;
  buildingId?: string | null;
  reason: string;
  googleEventId?: string | null;
  googleCalendarSyncUrl?: string | null;
}

export interface ReconcileAppointmentPayload {
  toStatus: Exclude<AppointmentCanonicalStatus, 'cancelled'>;
  googleSynced: boolean;
  source: 'google_rsvp' | 'google_slots' | 'clock';
  note?: string | null;
  metadata?: Record<string, unknown>;
}

interface AppointmentsStoreState {
  userKey: string | null;
  solicitudes: SolicitudAtencion[];
  occupiedSlots: OccupiedSlot[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
}

const SANTIAGO_TZ = 'America/Santiago';

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function santiagoWallUtcMs(utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SANTIAGO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcMs));
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return Date.UTC(
    read('year'),
    read('month') - 1,
    read('day'),
    read('hour') % 24,
    read('minute'),
    read('second')
  );
}

/**
 * Convierte fecha YYYY-MM-DD y hora HH:mm en America/Santiago a ISO UTC.
 */
export function santiagoLocalToIso(fechaIso: string, hhmm: string): string {
  const [yRaw, mRaw, dRaw] = fechaIso.split('-').map(Number);
  const [hRaw, minRaw] = hhmm.split(':').map(Number);
  const desiredUtcMs = Date.UTC(yRaw, mRaw - 1, dRaw, hRaw || 0, minRaw || 0, 0);

  let candidateMs = desiredUtcMs + 3 * 3_600_000;
  for (let i = 0; i < 2; i += 1) {
    const shownMs = santiagoWallUtcMs(candidateMs);
    candidateMs += desiredUtcMs - shownMs;
  }
  return new Date(candidateMs).toISOString();
}

export function canonicalStatusToEstado(
  status: AppointmentCanonicalStatus,
  slotKey: string,
  googleEventId?: string | null
): EstadoSolicitud {
  switch (status) {
    case 'confirmed':
      return 'Confirmada';
    case 'rescheduled':
      return 'Reprogramada por docente';
    case 'completed':
      return 'Realizada';
    case 'declined':
      return 'Declinada por docente';
    case 'cancelled':
      return 'Cancelada';
    case 'expired':
      return 'Sin respuesta';
    case 'pending':
    default:
      return slotKey.startsWith('gcal-') || Boolean(googleEventId)
        ? 'Pendiente en Google'
        : 'Registrada localmente';
  }
}

export function dtoToSolicitud(dto: AppointmentDto): SolicitudAtencion {
  const startDate = new Date(dto.startsAt);
  const endDate = new Date(dto.endsAt);

  const fechaIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: SANTIAGO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(startDate);

  const weekday = capitalize(
    startDate
      .toLocaleDateString('es-CL', { weekday: 'long', timeZone: SANTIAGO_TZ })
      .replace('.', '')
  );
  const dayNum = startDate.toLocaleDateString('es-CL', {
    day: '2-digit',
    timeZone: SANTIAGO_TZ,
  });
  const monthShort = capitalize(
    startDate
      .toLocaleDateString('es-CL', { month: 'short', timeZone: SANTIAGO_TZ })
      .replace('.', '')
  );
  const fechaTexto = `${weekday} ${dayNum} ${monthShort}`;

  const horaInicio = startDate.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: SANTIAGO_TZ,
  });
  const horaFin = endDate.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: SANTIAGO_TZ,
  });

  const creadaEn = new Date(dto.createdAt).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: SANTIAGO_TZ,
  });

  const ultimaSincronizacion = dto.lastSyncedAt
    ? new Date(dto.lastSyncedAt).toLocaleTimeString('es-CL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
        timeZone: SANTIAGO_TZ,
      })
    : undefined;

  return {
    id: dto.id,
    docenteId: dto.docenteId,
    docenteNombre: dto.docenteNombre,
    docenteCargo: dto.docenteCargo,
    unidadAcademica: dto.unidadAcademica,
    buildingId: dto.buildingId ?? undefined,
    bloqueId: dto.slotKey,
    fechaTexto,
    horarioTexto: `${horaInicio} - ${horaFin} hrs`,
    modalidad: dto.modality,
    motivo: dto.reason,
    creadaEn,
    estado: canonicalStatusToEstado(dto.status, dto.slotKey, dto.googleEventId),
    sincronizadaConGoogle: dto.googleSynced,
    ultimaSincronizacion,
    googleEventId: dto.googleEventId ?? undefined,
    reprogramadaPorDocente: dto.status === 'rescheduled',
    simulada: false,
    fechaIso,
    horaInicio,
    horaFin,
    startsAtIso: dto.startsAt,
    endsAtIso: dto.endsAt,
    confirmedAt: dto.confirmedAt,
    completedAt: dto.completedAt,
    cancelledAt: dto.cancelledAt,
    eventos: dto.events,
    docenteEmail: dto.docenteEmail,
    ubicacion: dto.location,
    googleCalendarSyncUrl: dto.googleCalendarSyncUrl ?? undefined,
  };
}

const SERVER_STATE: AppointmentsStoreState = {
  userKey: null,
  solicitudes: [],
  occupiedSlots: [],
  isLoading: false,
  hasLoaded: false,
  error: null,
};

let storeState: AppointmentsStoreState = SERVER_STATE;
const listeners = new Set<() => void>();
let inFlightFetch: Promise<void> | null = null;
let initializedForUser: string | null = null;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function setStoreState(patch: Partial<AppointmentsStoreState>) {
  storeState = { ...storeState, ...patch };
  emitChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): AppointmentsStoreState {
  return storeState;
}

function getServerSnapshot(): AppointmentsStoreState {
  return SERVER_STATE;
}

export function clearAppointmentsStore() {
  inFlightFetch = null;
  initializedForUser = null;
  if (
    storeState.userKey !== null ||
    storeState.solicitudes.length > 0 ||
    storeState.occupiedSlots.length > 0 ||
    storeState.hasLoaded ||
    storeState.isLoading ||
    storeState.error !== null
  ) {
    setStoreState({ ...SERVER_STATE });
  }
}

function upsertSolicitud(next: SolicitudAtencion) {
  const exists = storeState.solicitudes.some((item) => item.id === next.id);
  const solicitudes = exists
    ? storeState.solicitudes.map((item) => (item.id === next.id ? next : item))
    : [next, ...storeState.solicitudes];
  setStoreState({ solicitudes });
}

async function fetchAppointmentsForUser(userKey: string): Promise<void> {
  if (inFlightFetch && storeState.userKey === userKey) {
    return inFlightFetch;
  }

  setStoreState({ userKey, isLoading: true, error: null });

  async function executeFetch() {
    try {
      const res = await fetch('/api/atencion/appointments', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        if (storeState.userKey === userKey) {
          setStoreState({
            isLoading: false,
            hasLoaded: true,
            error:
              res.status === 401
                ? 'Sesión expirada.'
                : 'No pudimos cargar tus citas guardadas.',
          });
        }
        return;
      }

      const data = (await res.json()) as {
        appointments?: AppointmentDto[];
        occupiedSlots?: OccupiedSlot[];
      };

      if (storeState.userKey !== userKey) return;

      const solicitudes = Array.isArray(data.appointments)
        ? data.appointments.map(dtoToSolicitud)
        : [];
      const occupiedSlots = Array.isArray(data.occupiedSlots)
        ? data.occupiedSlots
        : [];

      setStoreState({
        solicitudes,
        occupiedSlots,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
    } catch {
      if (storeState.userKey === userKey) {
        setStoreState({
          isLoading: false,
          hasLoaded: true,
          error: 'No pudimos conectar con el servidor de citas.',
        });
      }
    } finally {
      if (inFlightFetch === run) {
        inFlightFetch = null;
      }
    }
  }

  const run = executeFetch();
  inFlightFetch = run;
  return run;
}

export type CreateAppointmentResult =
  | { ok: true; solicitud: SolicitudAtencion }
  | { ok: false; conflict: boolean; message: string };

export function useAppointments() {
  const session = useOptionalSession();
  const userKey = session?.user.id ?? null;
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (!userKey) {
      initializedForUser = null;
      if (storeState.userKey !== null || storeState.solicitudes.length > 0) {
        setStoreState({ ...SERVER_STATE });
      }
      return;
    }

    if (storeState.userKey !== userKey) {
      initializedForUser = userKey;
      setStoreState({
        userKey,
        solicitudes: [],
        occupiedSlots: [],
        isLoading: true,
        hasLoaded: false,
        error: null,
      });
      void fetchAppointmentsForUser(userKey);
      return;
    }

    if (initializedForUser !== userKey && !storeState.hasLoaded) {
      initializedForUser = userKey;
      void fetchAppointmentsForUser(userKey);
    }
  }, [userKey]);

  const refreshAppointments = useCallback(async () => {
    if (!userKey) return;
    await fetchAppointmentsForUser(userKey);
  }, [userKey]);

  const createAppointment = useCallback(
    async (payload: CreateAppointmentPayload): Promise<CreateAppointmentResult> => {
      const requestUserKey = userKey;
      try {
        const res = await fetch('/api/atencion/appointments', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.status === 409) {
          if (requestUserKey && storeState.userKey === requestUserKey) {
            void fetchAppointmentsForUser(requestUserKey);
          }
          return {
            ok: false,
            conflict: true,
            message: 'Este bloque acaba de ser reservado. Elige otro horario disponible.',
          };
        }

        if (!res.ok) {
          return {
            ok: false,
            conflict: false,
            message: 'No pudimos guardar tu solicitud en el servidor.',
          };
        }

        const data = (await res.json()) as { appointment?: AppointmentDto };
        if (!data.appointment) {
          return {
            ok: false,
            conflict: false,
            message: 'Respuesta inesperada al registrar la cita.',
          };
        }

        const solicitud = dtoToSolicitud(data.appointment);
        if (requestUserKey && storeState.userKey === requestUserKey) {
          upsertSolicitud(solicitud);
          setStoreState({
            occupiedSlots: [
              ...storeState.occupiedSlots,
              {
                docenteId: payload.docenteId,
                slotKey: payload.slotKey,
                startsAt: payload.startsAt,
              },
            ],
          });
        }
        return { ok: true, solicitud };
      } catch {
        return {
          ok: false,
          conflict: false,
          message: 'Error de conexión al registrar la solicitud.',
        };
      }
    },
    [userKey]
  );

  const syncAppointmentStatus = useCallback(
    async (
      appointmentId: string,
      payload: ReconcileAppointmentPayload
    ): Promise<SolicitudAtencion | null> => {
      const requestUserKey = userKey;
      try {
        const res = await fetch(
          `/api/atencion/appointments/${encodeURIComponent(appointmentId)}`,
          {
            method: 'PATCH',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );
        if (!res.ok) return null;
        const data = (await res.json()) as { appointment?: AppointmentDto };
        if (!data.appointment) return null;
        const solicitud = dtoToSolicitud(data.appointment);
        if (requestUserKey && storeState.userKey === requestUserKey) {
          upsertSolicitud(solicitud);
        }
        return solicitud;
      } catch {
        return null;
      }
    },
    [userKey]
  );

  const cancelAppointment = useCallback(
    async (appointmentId: string): Promise<SolicitudAtencion | null> => {
      const requestUserKey = userKey;
      try {
        const res = await fetch(
          `/api/atencion/appointments/${encodeURIComponent(appointmentId)}`,
          {
            method: 'DELETE',
            credentials: 'same-origin',
          }
        );
        if (!res.ok) return null;
        const data = (await res.json()) as { appointment?: AppointmentDto };
        if (!data.appointment) return null;
        const solicitud = dtoToSolicitud(data.appointment);
        if (requestUserKey && storeState.userKey === requestUserKey) {
          upsertSolicitud(solicitud);
          setStoreState({
            occupiedSlots: storeState.occupiedSlots.filter(
              (slot) =>
                !(
                  slot.docenteId === solicitud.docenteId &&
                  slot.slotKey === solicitud.bloqueId
                )
            ),
          });
        }
        return solicitud;
      } catch {
        return null;
      }
    },
    [userKey]
  );

  const isCurrentUser = Boolean(userKey) && state.userKey === userKey;

  return {
    solicitudes: isCurrentUser ? state.solicitudes : [],
    occupiedSlots: isCurrentUser ? state.occupiedSlots : [],
    isLoading: isCurrentUser ? state.isLoading : Boolean(userKey),
    hasLoaded: isCurrentUser ? state.hasLoaded : false,
    error: isCurrentUser ? state.error : null,
    refreshAppointments,
    createAppointment,
    syncAppointmentStatus,
    cancelAppointment,
  };
}
