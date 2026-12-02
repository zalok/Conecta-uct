import type {
  AppointmentCanonicalStatus,
  EstadoSolicitud,
  SolicitudAtencion,
} from '@/types/atencion';

export function estadoToCanonicalStatus(
  estado: EstadoSolicitud
): AppointmentCanonicalStatus {
  switch (estado) {
    case 'Confirmada':
      return 'confirmed';
    case 'Reprogramada por docente':
      return 'rescheduled';
    case 'Realizada':
      return 'completed';
    case 'Declinada por docente':
      return 'declined';
    case 'Cancelada':
      return 'cancelled';
    case 'Sin respuesta':
      return 'expired';
    case 'Pendiente en Google':
    case 'Registrada localmente':
    case 'Enviada':
    default:
      return 'pending';
  }
}

export interface GoogleEventCheck {
  exists?: boolean;
  status?: string;
  rsvpStatus?: string;
  error?: string;
}

const DECLINED_RSVP = new Set(['NO', 'DECLINED']);
const CONFIRMED_RSVP = new Set(['YES', 'ACCEPTED']);
const PENDING_RSVP = new Set([
  'INVITED',
  'MAYBE',
  'NEEDSACTION',
  'TENTATIVE',
  'AWAITING',
]);

export function isRealGoogleEventId(eventId?: string): eventId is string {
  return Boolean(eventId && !eventId.startsWith('gcal-evt-'));
}

function withSyncStatus(
  req: SolicitudAtencion,
  estado: SolicitudAtencion['estado'],
  sincronizadaConGoogle: boolean,
  syncTimestamp: string
): SolicitudAtencion {
  return {
    ...req,
    estado,
    sincronizadaConGoogle,
    ultimaSincronizacion: syncTimestamp,
  };
}

/**
 * Reconcilia el estado local de una cita vinculada a Google Calendar usando
 * primero la respuesta real de RSVP del evento y, como respaldo, la
 * disponibilidad del bloque en Google Appointment Schedule.
 */
export function reconcileSolicitudWithGoogle(
  req: SolicitudAtencion,
  freeSlotIds: ReadonlySet<string>,
  eventCheck: GoogleEventCheck | null | undefined,
  syncTimestamp: string
): SolicitudAtencion {
  if (
    !req.bloqueId.startsWith('gcal-') ||
    req.estado === 'Cancelada' ||
    req.estado === 'Realizada' ||
    req.estado === 'Sin respuesta'
  ) {
    return req;
  }

  if (eventCheck && !eventCheck.error) {
    if (eventCheck.exists === false || eventCheck.status === 'deleted') {
      return withSyncStatus(req, 'Declinada por docente', false, syncTimestamp);
    }

    const rsvp = eventCheck.rsvpStatus?.trim().toUpperCase();
    if (rsvp) {
      if (DECLINED_RSVP.has(rsvp)) {
        return withSyncStatus(req, 'Declinada por docente', false, syncTimestamp);
      }
      if (CONFIRMED_RSVP.has(rsvp)) {
        return withSyncStatus(req, 'Confirmada', true, syncTimestamp);
      }
      if (PENDING_RSVP.has(rsvp)) {
        return withSyncStatus(req, 'Pendiente en Google', false, syncTimestamp);
      }
    }
  }

  const sigueLibreEnGoogle = freeSlotIds.has(req.bloqueId);

  if (!sigueLibreEnGoogle) {
    if (req.estado === 'Declinada por docente') {
      return { ...req, ultimaSincronizacion: syncTimestamp };
    }
    return withSyncStatus(req, 'Confirmada', true, syncTimestamp);
  }

  if (req.sincronizadaConGoogle) {
    return withSyncStatus(req, 'Declinada por docente', false, syncTimestamp);
  }

  return withSyncStatus(req, 'Pendiente en Google', false, syncTimestamp);
}
