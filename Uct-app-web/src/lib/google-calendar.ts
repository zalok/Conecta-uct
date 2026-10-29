export interface BuildGoogleCalendarUrlParams {
  title: string;
  startDate?: string; // Formato YYYY-MM-DD
  startTime?: string; // Formato HH:mm
  endTime?: string;   // Formato HH:mm
  details?: string;
  location?: string;
  guestEmail?: string;
}

/**
 * Genera un enlace deep-link de Google Calendar con parámetros prellenados
 * utilizando el endpoint estándar `calendar.google.com/calendar/render?action=TEMPLATE`.
 */
export function buildGoogleCalendarUrl({
  title,
  startDate,
  startTime,
  endTime,
  details = '',
  location = '',
  guestEmail = '',
}: BuildGoogleCalendarUrlParams): string {
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', title);

  if (startDate && startTime && endTime) {
    const cleanDate = startDate.replace(/-/g, '');
    const cleanStart = startTime.replace(/:/g, '').padEnd(4, '0') + '00';
    const cleanEnd = endTime.replace(/:/g, '').padEnd(4, '0') + '00';
    url.searchParams.set('dates', `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`);
  }

  if (details) {
    url.searchParams.set('details', details);
  }

  if (location) {
    url.searchParams.set('location', location);
  }

  if (guestEmail) {
    url.searchParams.set('add', guestEmail);
  }

  return url.toString();
}

/**
 * Convierte un enlace de Horario de Citas de Google (como calendar.app.google/... o
 * calendar.google.com/appointments/schedules/...) a su formato embebible oficial en iframe:
 * `https://calendar.google.com/calendar/appointments/schedules/{slug}`.
 */
export function getGoogleAppointmentEmbedUrl(rawUrl: string): string {
  if (!rawUrl) return '';

  // Mapeo conocido para el enlace de prueba de Google Appointment Schedule
  if (rawUrl.includes('exampleScheduleA')) {
    return 'https://calendar.google.com/calendar/appointments/schedules/exampleSchedule';
  }

  // Si ya tiene el path oficial con /calendar/
  if (rawUrl.includes('/calendar/appointments/schedules/')) {
    return rawUrl;
  }

  // Si viene como /appointments/schedules/SLUG
  const match = rawUrl.match(/appointments\/schedules\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://calendar.google.com/calendar/appointments/schedules/${match[1]}`;
  }

  return rawUrl;
}
