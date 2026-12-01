import type { Account, academicStore } from './academic-store';
import type { AppointmentDto } from './appointments';
import {
  CalendarUnavailable, calendarEventId, cancelCalendarEvent,
  isCalendarPilotSlot, readCalendarResponse, sendCalendarInvitation,
} from './google-calendar';

type Store = ReturnType<typeof academicStore>;

export async function sendAppointmentInvitation(store: Store, account: Account, appointment: AppointmentDto) {
  if (!isCalendarPilotSlot(appointment.slotKey) || appointment.status !== 'pending' || appointment.googleEventId) return appointment;
  try {
    const eventId = await sendCalendarInvitation(appointment, account.email);
    if (!eventId) return appointment;
    // The saved request can recover this same event ID if the update fails.
    const attached = await store.attachCalendarEvent(account.id, appointment.id, eventId).catch(() => null);
    if (attached === null) return appointment;
    if (!attached) {
      await cancelCalendarEvent(appointment.id);
      return appointment;
    }
    return { ...appointment, googleEventId: eventId };
  } catch (error) {
    if (error instanceof CalendarUnavailable) return appointment;
    throw error;
  }
}

export async function syncAppointmentInvitation(store: Store, account: Account, appointment: AppointmentDto) {
  if (!isCalendarPilotSlot(appointment.slotKey) || appointment.googleEventId !== calendarEventId(appointment.id) ||
    !['pending', 'confirmed', 'rescheduled'].includes(appointment.status)) return appointment;
  try {
    const toStatus = await readCalendarResponse(appointment);
    if (!toStatus || toStatus === appointment.status) return appointment;
    return await store.reconcileAppointment(account.id, appointment.id, {
      toStatus, googleSynced: toStatus === 'confirmed', source: 'google_rsvp', note: null, metadata: {},
    }) ?? appointment;
  } catch (error) {
    if (error instanceof CalendarUnavailable) return appointment;
    throw error;
  }
}
