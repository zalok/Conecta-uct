import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withApiErrors } from '@/lib/api-errors';
import { hashToken, sessionToken } from '@/lib/auth';
import { calendarPilotTeacherId, CalendarUnavailable, freeCalendarSlots, publishedCalendarSlots } from '@/lib/google-calendar';

const ROUTE = '/api/*' as const;

export const GET = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  const token = sessionToken(request);
  const store = academicStore(config);
  if (!token || !await store.session(hashToken(token))) return apiError(401, request, ROUTE);

  const row = await store.appointmentTeacher(calendarPilotTeacherId());
  if (!row) return apiError(503, request, ROUTE, undefined, 'configuration');
  const docente = { id: row.id, nombre: row.nombre,
    cargo: row.cargo === 'Jefatura de Carrera' ? row.cargo : 'Profesor',
    unidadAcademica: row.unidad_academica, ubicacion: row.ubicacion,
    buildingId: row.building_id ?? undefined };
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const slots = await freeCalendarSlots(row.email, publishedCalendarSlots());
    return Response.json({ docente, slots, availabilityUnavailable: false }, { headers });
  } catch (error) {
    if (error instanceof CalendarUnavailable) {
      return Response.json({ docente, slots: [], availabilityUnavailable: true }, { headers });
    }
    throw error;
  }
});
