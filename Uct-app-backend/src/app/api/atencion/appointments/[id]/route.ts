import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withApiErrors } from '@/lib/api-errors';
import { isUuid } from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';
import { sendAppointmentInvitation } from '@/lib/appointment-calendar';
import { CalendarUnavailable, cancelCalendarEvent, isCalendarPilotSlot } from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/atencion/appointments/*' as const;

function appointmentIdFromUrl(url: string): string {
  const path = new URL(url).pathname.replace(/\/+$/, '');
  return path.split('/').pop() ?? '';
}

export const PATCH = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const appointmentId = appointmentIdFromUrl(request.url);
  if (!isUuid(appointmentId)) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const { appointments } = await store.listAppointments(account.id);
  const appointment = appointments.find(({ id }) => id === appointmentId);
  if (!appointment) return apiError(404, request, ROUTE, undefined, 'appointments_write');
  if (!isCalendarPilotSlot(appointment.slotKey) || appointment.status !== 'pending') return apiError(409, request, ROUTE);
  const updated = await sendAppointmentInvitation(store, account, appointment);
  if (!updated.googleEventId) return apiError(503, request, ROUTE, undefined, 'appointments_write');
  return Response.json({ appointment: updated }, { headers: SAFE_HEADERS });
});

export const DELETE = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const appointmentId = appointmentIdFromUrl(request.url);
  if (!isUuid(appointmentId)) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const { appointments } = await store.listAppointments(account.id);
  const appointment = appointments.find(({ id }) => id === appointmentId);
  if (!appointment) return apiError(404, request, ROUTE, undefined, 'appointments_write');
  try {
    if (isCalendarPilotSlot(appointment.slotKey) && ['pending', 'confirmed', 'rescheduled', 'cancelled'].includes(appointment.status)) {
      await cancelCalendarEvent(appointment.id);
    }
  } catch (error) {
    if (error instanceof CalendarUnavailable) return apiError(503, request, ROUTE, undefined, 'appointments_write');
    throw error;
  }
  const cancelled = await store.cancelAppointment(account.id, appointmentId);
  if (!cancelled) {
    return apiError(404, request, ROUTE, undefined, 'appointments_write');
  }
  if (isCalendarPilotSlot(cancelled.slotKey) && cancelled.googleEventId && !appointment.googleEventId) {
    try {
      await cancelCalendarEvent(cancelled.id);
    } catch (error) {
      if (error instanceof CalendarUnavailable) return apiError(503, request, ROUTE, undefined, 'appointments_write');
      throw error;
    }
  }

  return Response.json({ appointment: cancelled }, { headers: SAFE_HEADERS });
});
