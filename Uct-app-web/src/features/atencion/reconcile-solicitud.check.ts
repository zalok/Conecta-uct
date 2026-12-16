import assert from 'node:assert/strict';
import type { SolicitudAtencion } from '@/types/atencion';
import {
  estadoToCanonicalStatus,
  isRealGoogleEventId,
  reconcileSolicitudWithGoogle,
} from './reconcile-solicitud';

const SYNC_TIME = '12:00:00';

function baseGoogleRequest(
  overrides: Partial<SolicitudAtencion> = {}
): SolicitudAtencion {
  return {
    id: 'req-1',
    docenteId: 'doc-test-01',
    docenteNombre: 'Mg. Docente Demo',
    docenteCargo: 'Profesor',
    unidadAcademica: 'Ingeniería Civil en Informática',
    bloqueId: 'gcal-doc-test-01-1793389500',
    fechaTexto: 'Jueves 26 Nov',
    horarioTexto: '10:00 - 10:30 hrs',
    modalidad: 'Presencial',
    motivo: 'Revisión de avance',
    creadaEn: '24 nov 2026, 11:55',
    estado: 'Pendiente en Google',
    sincronizadaConGoogle: false,
    googleEventId: 'abc123@google.com',
    simulada: true,
    ...overrides,
  };
}

const freeWithSlot = new Set(['gcal-doc-test-01-1793389500']);
const emptyFree = new Set<string>();

// 1. Nueva cita con bloque libre e INVITED sigue Pendiente en Google
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'INVITED' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Pendiente en Google');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 2. Nueva cita con bloque libre y sin eventCheck sigue Pendiente (no declinada)
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    null,
    SYNC_TIME
  );
  assert.equal(result.estado, 'Pendiente en Google');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 3. Cita ya Declinada por docente es terminal y no revive aunque INVITED siga llegando
{
  const declinedReq = baseGoogleRequest({
    estado: 'Declinada por docente',
    sincronizadaConGoogle: false,
  });
  const result = reconcileSolicitudWithGoogle(
    declinedReq,
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'INVITED' },
    SYNC_TIME
  );
  assert.equal(result, declinedReq);
}

// 4. RSVP MAYBE mantiene Pendiente en Google
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'MAYBE' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Pendiente en Google');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 5. RSVP YES confirma la cita y marca sincronizadaConGoogle
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'YES' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Confirmada');
  assert.equal(result.sincronizadaConGoogle, true);
}

// 6. RSVP NO desde pendiente pasa a Declinada por docente
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'NO' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Declinada por docente');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 7. Evento eliminado en Google pasa a Declinada por docente
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { exists: false, status: 'deleted' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Declinada por docente');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 8. Respaldo sin eventCheck: pendiente cuyo bloque desaparece pasa a Confirmada
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    emptyFree,
    null,
    SYNC_TIME
  );
  assert.equal(result.estado, 'Confirmada');
  assert.equal(result.sincronizadaConGoogle, true);
}

// 9. Respaldo sin eventCheck: confirmada cuyo bloque reaparece pasa a Declinada
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest({
      estado: 'Confirmada',
      sincronizadaConGoogle: true,
    }),
    freeWithSlot,
    null,
    SYNC_TIME
  );
  assert.equal(result.estado, 'Declinada por docente');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 10. Respaldo sin eventCheck: ya declinada es terminal y permanece intacta aunque falte el bloque
{
  const declinedReq = baseGoogleRequest({
    estado: 'Declinada por docente',
    sincronizadaConGoogle: false,
  });
  const result = reconcileSolicitudWithGoogle(
    declinedReq,
    emptyFree,
    null,
    SYNC_TIME
  );
  assert.equal(result, declinedReq);
}

// 11. Error del bridge cae al respaldo por bloque libre y mantiene Pendiente
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest(),
    freeWithSlot,
    { error: 'timeout' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Pendiente en Google');
  assert.equal(result.sincronizadaConGoogle, false);
}

// 12. Solicitud local no vinculada a Google permanece intacta
{
  const localReq = baseGoogleRequest({
    bloqueId: 'blk-01',
    estado: 'Registrada localmente',
    googleEventId: undefined,
  });
  const result = reconcileSolicitudWithGoogle(
    localReq,
    freeWithSlot,
    { exists: false, status: 'deleted' },
    SYNC_TIME
  );
  assert.equal(result, localReq);
}

// 13. Identificación de IDs reales vs simulados de Google Calendar
{
  assert.equal(isRealGoogleEventId(undefined), false);
  assert.equal(isRealGoogleEventId(''), false);
  assert.equal(isRealGoogleEventId('gcal-evt-123'), false);
  assert.equal(isRealGoogleEventId('abc123@google.com'), true);
}

// 14. Cita Realizada no muta ante reconciliación Google
{
  const completedReq = baseGoogleRequest({
    estado: 'Realizada',
    sincronizadaConGoogle: true,
  });
  assert.equal(
    reconcileSolicitudWithGoogle(
      completedReq,
      freeWithSlot,
      { exists: false, status: 'deleted' },
      SYNC_TIME
    ),
    completedReq
  );
}

// 15. Cita Sin respuesta o Cancelada no muta ante reconciliación Google
{
  const expiredReq = baseGoogleRequest({ estado: 'Sin respuesta' });
  const cancelledReq = baseGoogleRequest({ estado: 'Cancelada' });
  assert.equal(
    reconcileSolicitudWithGoogle(
      expiredReq,
      emptyFree,
      { exists: true, status: 'active', rsvpStatus: 'YES' },
      SYNC_TIME
    ),
    expiredReq
  );
  assert.equal(
    reconcileSolicitudWithGoogle(
      cancelledReq,
      emptyFree,
      { exists: true, status: 'active', rsvpStatus: 'YES' },
      SYNC_TIME
    ),
    cancelledReq
  );
}

// 16. Mapeo de EstadoSolicitud a estado canónico de Supabase
{
  assert.equal(estadoToCanonicalStatus('Pendiente en Google'), 'pending');
  assert.equal(estadoToCanonicalStatus('Confirmada'), 'confirmed');
  assert.equal(estadoToCanonicalStatus('Realizada'), 'completed');
  assert.equal(estadoToCanonicalStatus('Sin respuesta'), 'expired');
  assert.equal(estadoToCanonicalStatus('Declinada por docente'), 'declined');
  assert.equal(estadoToCanonicalStatus('Cancelada'), 'cancelled');
}

// 17. Cita Declinada con bloque libre en Google y sin RSVP no vuelve a Pendiente en Google
{
  const declinedReq = baseGoogleRequest({
    estado: 'Declinada por docente',
    sincronizadaConGoogle: false,
  });
  assert.equal(
    reconcileSolicitudWithGoogle(declinedReq, freeWithSlot, null, SYNC_TIME),
    declinedReq
  );
  assert.equal(
    reconcileSolicitudWithGoogle(
      declinedReq,
      freeWithSlot,
      { exists: true, status: 'active' },
      SYNC_TIME
    ),
    declinedReq
  );
}

console.log('OK: reconcile-solicitud.check.ts (17 checks)');
