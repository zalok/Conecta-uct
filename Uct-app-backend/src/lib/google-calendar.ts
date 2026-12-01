import type { AppointmentDto } from './appointments';

export function calendarPilotTeacherId() {
  return process.env.GOOGLE_CALENDAR_PILOT_TEACHER_ID?.trim() || 'doc-test-01';
}
const SLOT_PREFIX = 'gcal-api-';
const API = 'https://www.googleapis.com/calendar/v3';

export class CalendarUnavailable extends Error {}

interface Slot {
  id: string;
  startsAt: string;
  endsAt: string;
}

export function publishedCalendarSlots(now = Date.now()): Slot[] {
  try {
    const parsed: unknown = JSON.parse(process.env.GOOGLE_CALENDAR_PILOT_SLOTS ?? 'null');
    if (!Array.isArray(parsed) || parsed.length > 100) throw new Error();
    const slots = parsed.map((entry) => {
      const parseTime = (value: unknown) => {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(value)) throw new Error();
        const local = value.slice(0, 16);
        if (!new Date(`${local}Z`).toISOString().startsWith(local)) throw new Error();
        return new Date(value).toISOString();
      };
      const startsAt = parseTime(entry?.startsAt);
      const endsAt = parseTime(entry?.endsAt);
      const start = Date.parse(startsAt);
      if (Date.parse(endsAt) <= start || Date.parse(endsAt) - start > 120 * 60_000) throw new Error();
      return { id: `${SLOT_PREFIX}${start / 1000}`, startsAt, endsAt };
    }).filter(({ startsAt }) => Date.parse(startsAt) > now)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    if (slots.some((slot, i) => i > 0 && slots[i - 1].endsAt > slot.startsAt)) throw new Error();
    return slots;
  } catch {
    throw new CalendarUnavailable();
  }
}

let access: { key: string; token: string; until: number } | undefined;

async function request(url: string, init: RequestInit) {
  try {
    return await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(5_000) });
  } catch {
    throw new CalendarUnavailable();
  }
}

async function json<T>(response: Response): Promise<T> {
  try {
    if (!response.ok) throw new Error();
    return await response.json() as T;
  } catch {
    throw new CalendarUnavailable();
  }
}

async function calendarRequest(path: string, init: RequestInit = {}) {
  const { GOOGLE_CALENDAR_CLIENT_ID: clientId, GOOGLE_CALENDAR_CLIENT_SECRET: secret,
    GOOGLE_CALENDAR_REFRESH_TOKEN: refreshToken } = process.env;
  if (!clientId || !secret || !refreshToken) throw new CalendarUnavailable();
  const key = `${clientId}\n${secret}\n${refreshToken}`;
  if (!access || access.key !== key || access.until <= Date.now()) {
    const response = await request('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({ client_id: clientId, client_secret: secret,
        refresh_token: refreshToken, grant_type: 'refresh_token' }),
    });
    const { access_token, expires_in } = await json<{ access_token: string; expires_in: number }>(response);
    if (!access_token || !Number.isFinite(expires_in)) throw new CalendarUnavailable();
    access = { key, token: access_token, until: Date.now() + (expires_in - 60) * 1000 };
  }
  const response = await request(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${access.token}`, 'Content-Type': 'application/json' },
  });
  if (response.status === 401) access = undefined;
  return response;
}

export async function freeCalendarSlots(teacherEmail: string, slots: Slot[]): Promise<Slot[]> {
  if (slots.length === 0) return [];
  const calendarId = process.env.GOOGLE_CALENDAR_PILOT_CALENDAR_ID?.trim() || teacherEmail;
  const response = await calendarRequest('/freeBusy', {
    method: 'POST',
    body: JSON.stringify({ timeMin: slots[0].startsAt, timeMax: slots.at(-1)?.endsAt, items: [{ id: calendarId }] }),
  });
  const result = await json<{ calendars?: Record<string, { busy?: { start: string; end: string }[]; errors?: unknown[] }> }>(response);
  const calendar = result.calendars?.[calendarId];
  if (!Array.isArray(calendar?.busy) || calendar.errors?.length) throw new CalendarUnavailable();
  const busy = calendar.busy.map(({ start, end }) => ({ start: Date.parse(start), end: Date.parse(end) }));
  if (busy.some(({ start, end }) => !Number.isFinite(start) || !Number.isFinite(end))) throw new CalendarUnavailable();
  return slots.filter(({ startsAt, endsAt }) => !busy.some(({ start, end }) => start < Date.parse(endsAt) && end > Date.parse(startsAt)));
}

export function isCalendarPilotSlot(slotKey: string) {
  return slotKey.startsWith(SLOT_PREFIX);
}

export function calendarEventId(appointmentId: string) {
  return `uct${appointmentId.replaceAll('-', '')}`;
}

const EVENTS = '/calendars/primary/events';

interface CalendarEvent {
  id: string;
  status?: string;
  attendees?: { email?: string; responseStatus?: string }[];
}

async function readCalendarEvent(id: string): Promise<CalendarEvent | null> {
  const response = await calendarRequest(`${EVENTS}/${id}`);
  if (response.status === 404 || response.status === 410) return null;
  return json<CalendarEvent>(response);
}

export async function sendCalendarInvitation(appointment: AppointmentDto, studentEmail: string): Promise<string | null> {
  const id = calendarEventId(appointment.id);
  const existing = await readCalendarEvent(id);
  if (existing) return existing.status === 'cancelled' ? null : id;
  if (appointment.docenteId !== calendarPilotTeacherId()) return null;
  const slot = publishedCalendarSlots().find(({ id, startsAt, endsAt }) =>
    id === appointment.slotKey && Date.parse(startsAt) === Date.parse(appointment.startsAt) &&
    Date.parse(endsAt) === Date.parse(appointment.endsAt));
  if (!slot || !(await freeCalendarSlots(appointment.docenteEmail, [slot])).length) return null;

  const response = await calendarRequest(`${EVENTS}?sendUpdates=all`, {
    method: 'POST',
    body: JSON.stringify({ id, summary: 'Consulta de Atención docente · Conecta UCT',
      start: { dateTime: appointment.startsAt }, end: { dateTime: appointment.endsAt },
      location: appointment.location, guestsCanInviteOthers: false,
      attendees: [...new Set([appointment.docenteEmail, studentEmail])].map((email) => ({ email })) }),
  });
  const event = response.status === 409 ? await readCalendarEvent(id) : await json<CalendarEvent>(response);
  return event?.id === id && event.status !== 'cancelled' ? id : null;
}

export async function readCalendarResponse(appointment: AppointmentDto) {
  const event = await readCalendarEvent(calendarEventId(appointment.id));
  if (!event || event.status === 'cancelled') return 'declined';
  const response = event.attendees?.find(({ email }) => email?.toLowerCase() === appointment.docenteEmail.toLowerCase())?.responseStatus;
  if (response === 'accepted') return 'confirmed';
  if (response === 'declined') return 'declined';
  if (response === 'needsAction' || response === 'tentative') return 'pending';
  return null;
}

export async function cancelCalendarEvent(appointmentId: string) {
  const response = await calendarRequest(`${EVENTS}/${calendarEventId(appointmentId)}?sendUpdates=all`, { method: 'DELETE' });
  if (!response.ok && response.status !== 404 && response.status !== 410) throw new CalendarUnavailable();
}
