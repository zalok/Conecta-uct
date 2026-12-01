import { expect, spyOn, test } from 'bun:test';
import type { AppointmentDto } from './appointments';
import {
  CalendarUnavailable, calendarEventId, cancelCalendarEvent, freeCalendarSlots,
  publishedCalendarSlots, readCalendarResponse, sendCalendarInvitation,
} from './google-calendar';

test('Calendar filters occupied slots and checks the actual invitation on retries and RSVP', async () => {
  const calendarId = 'office-hours@group.calendar.google.com';
  const env = {
    GOOGLE_CALENDAR_CLIENT_ID: 'test-id', GOOGLE_CALENDAR_CLIENT_SECRET: 'test-secret',
    GOOGLE_CALENDAR_REFRESH_TOKEN: 'test-refresh', GOOGLE_CALENDAR_PILOT_TEACHER_ID: 'doc-test-01',
    GOOGLE_CALENDAR_PILOT_CALENDAR_ID: calendarId,
    GOOGLE_CALENDAR_PILOT_SLOTS: JSON.stringify([
      { startsAt: '2099-10-05T15:00Z', endsAt: '2099-10-05T15:30Z' },
      { startsAt: '2099-10-05T15:30Z', endsAt: '2099-10-05T16:00Z' },
    ]),
  };
  const previous = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  Object.assign(process.env, env);
  const teacher = 'teacher@example.test';
  const student = 'student@example.test';
  let rsvp = 'needsAction';
  let fail = false;
  let eventId: string | undefined;
  let insertCount = 0;
  const fakeFetch: typeof fetch = Object.assign(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.hostname === 'oauth2.googleapis.com') {
      return Response.json({ access_token: 'test-access', expires_in: 3600 });
    }
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-access');
    if (fail) return new Response(null, { status: 503 });
    if (url.pathname.endsWith('/freeBusy')) {
      expect(JSON.parse(String(init?.body)).items).toEqual([{ id: calendarId }]);
      return Response.json({ calendars: { [calendarId]: { busy: [{
        start: '2099-10-05T15:00Z', end: '2099-10-05T15:30Z',
      }] } } });
    }
    if (init?.method === 'POST') {
      insertCount++;
      const body = JSON.parse(String(init.body));
      expect(url.searchParams.get('sendUpdates')).toBe('all');
      expect(body.attendees).toEqual([{ email: teacher }, { email: student }]);
      expect(body).not.toHaveProperty('description');
      eventId = body.id;
      return Response.json({ id: eventId });
    }
    if (init?.method === 'DELETE') {
      expect(url.searchParams.get('sendUpdates')).toBe('all');
      eventId = undefined;
      return new Response(null, { status: 204 });
    }
    return eventId ? Response.json({ id: eventId, attendees: [
      { email: student, responseStatus: 'accepted' }, { email: teacher, responseStatus: rsvp },
    ] }) : new Response(null, { status: 404 });
  }, { preconnect: fetch.preconnect });
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(fakeFetch);
  try {
    const slots = publishedCalendarSlots();
    const available = await freeCalendarSlots(teacher, slots);
    expect(available).toEqual([slots[1]]);
    const appointment = {
      ...available[0], id: '1b718aa2-1937-44da-86a8-b7040cf26bb9',
      slotKey: available[0].id, docenteId: 'doc-test-01', docenteEmail: teacher, location: 'Sala de prueba',
    } as AppointmentDto;
    expect(await sendCalendarInvitation(appointment, student)).toBe(calendarEventId(appointment.id));
    expect(await sendCalendarInvitation(appointment, student)).toBe(calendarEventId(appointment.id));
    expect(insertCount).toBe(1);
    expect(await readCalendarResponse(appointment)).toBe('pending');
    rsvp = 'accepted';
    expect(await readCalendarResponse(appointment)).toBe('confirmed');
    rsvp = 'declined';
    expect(await readCalendarResponse(appointment)).toBe('declined');
    fail = true;
    await expect(readCalendarResponse(appointment)).rejects.toBeInstanceOf(CalendarUnavailable);
    fail = false;
    await cancelCalendarEvent(appointment.id);
    expect(eventId).toBeUndefined();
  } finally {
    fetchSpy.mockRestore();
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
