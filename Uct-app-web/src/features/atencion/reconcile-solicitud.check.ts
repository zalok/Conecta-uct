import assert from 'node:assert/strict';
import type { SolicitudAtencion } from '@/types/atencion';
import {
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

// 3. Cita dañada en localStorage como Declinada pero con INVITED se corrige a Pendiente
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest({
      estado: 'Declinada por docente',
      sincronizadaConGoogle: true,
    }),
    freeWithSlot,
    { exists: true, status: 'active', rsvpStatus: 'INVITED' },
    SYNC_TIME
  );
  assert.equal(result.estado, 'Pendiente en Google');
  assert.equal(result.sincronizadaConGoogle, false);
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

// 10. Respaldo sin eventCheck: ya declinada no se confirma aunque falte el bloque
{
  const result = reconcileSolicitudWithGoogle(
    baseGoogleRequest({
      estado: 'Declinada por docente',
      sincronizadaConGoogle: false,
    }),
    emptyFree,
    null,
    SYNC_TIME
  );
  assert.equal(result.estado, 'Declinada por docente');
  assert.equal(result.sincronizadaConGoogle, false);
  assert.equal(result.ultimaSincronizacion, SYNC_TIME);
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

console.log('OK: reconcile-solicitud.check.ts (13 checks)');
