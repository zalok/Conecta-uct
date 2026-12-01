import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withApiErrors } from '@/lib/api-errors';
import {
  AppointmentConflictError,
  parseCreateAppointmentInput,
  readBoundedJson,
  resolveClockTransition,
  type CreateAppointmentInput,
} from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';
import { sendAppointmentInvitation, syncAppointmentInvitation } from '@/lib/appointment-calendar';
import { calendarPilotTeacherId, CalendarUnavailable, freeCalendarSlots, isCalendarPilotSlot, publishedCalendarSlots } from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/atencion/appointments' as const;

export const GET = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const now = new Date();
  const payload = await store.listAppointments(account.id, now.toISOString(), false);
  const synchronized = await Promise.all(payload.appointments.map((appointment) =>
    syncAppointmentInvitation(store, account, appointment)
  ));
  const changed = synchronized.some((appointment, i) => appointment !== payload.appointments[i]);
  const timeElapsed = synchronized.some(({ status, endsAt }) =>
    resolveClockTransition({ status, ends_at: endsAt }, now.getTime())
  );
  const result = changed || timeElapsed ? await store.listAppointments(account.id, now.toISOString()) : payload;
  return Response.json(result, { headers: SAFE_HEADERS });
});

export const POST = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  let input: CreateAppointmentInput;
  try {
    const raw = await readBoundedJson(request);
    input = parseCreateAppointmentInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  try {
    input.googleEventId = null;
    if (input.docenteId === calendarPilotTeacherId()) {
      const docente = await store.appointmentTeacher(input.docenteId);
      const slot = publishedCalendarSlots().find(({ id }) => id === input.slotKey);
      if (!docente || !slot) return apiError(409, request, ROUTE);
      if (!(await freeCalendarSlots(docente.email, [slot])).length) return apiError(409, request, ROUTE);
      input = { ...input, startsAt: slot.startsAt, endsAt: slot.endsAt, modality: 'Presencial',
        location: docente.ubicacion, buildingId: docente.building_id, googleCalendarSyncUrl: null };
    } else if (isCalendarPilotSlot(input.slotKey)) {
      return apiError(400, request, ROUTE);
    }
    const saved = await store.createAppointment(account.id, input);
    const appointment = saved && await sendAppointmentInvitation(store, account, saved);
    if (!appointment) {
      return apiError(400, request, ROUTE);
    }
    return Response.json({ appointment }, { status: 201, headers: SAFE_HEADERS });
  } catch (error) {
    if (error instanceof CalendarUnavailable) return apiError(503, request, ROUTE, undefined, 'appointments_write');
    if (error instanceof AppointmentConflictError) {
      return apiError(409, request, ROUTE, undefined, 'appointments_write');
    }
    throw error;
  }
});
