const santiagoDateTimeFormatter = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Formatea un timestamp ISO en hora de Santiago (24 h) usando `formatToParts`
 * para evitar diferencias de ICU (`a.m.` vs `a. m.`) entre servidor y navegador.
 */
export function formatSantiagoDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';

  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const part of santiagoDateTimeFormatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }

  const hour = parts.hour === '24' ? '00' : (parts.hour ?? '00');
  return `${parts.day}-${parts.month}-${parts.year}, ${hour}:${parts.minute} hrs`;
}
