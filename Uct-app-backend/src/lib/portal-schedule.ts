import { load } from 'cheerio';

export type ScheduleContext = {
  registration: string; academicYear: number; semester: number;
  career: string; plan: string; mention: string; module: string;
};
export type WeeklySchedule = {
  academicYear: number; semester: number; mention: string; module: string;
  provisional: boolean; timeZone: 'America/Santiago';
  classes: {
    courseCode: string; courseName: string; section: string; group: string;
    dayOfWeek: number; startTime: string; endTime: string;
    periodStart: string; periodEnd: string; room: string; building: string; campus: string;
  }[];
};
function requireValue(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid portal schedule');
}

export function scheduleContext(html: string, program: { registration: string; code: string; plan: string }, subject: string): ScheduleContext {
  const $ = load(html);
  // Read numeric literals from the portal's postMessage payload; never evaluate scripts.
  const payloads = [...$('script').text().matchAll(/\.postMessage\(\s*\{([^{}]{1,2000})\}\s*,/g)]
    .filter(match => /\bregistro_alu\s*:/.test(match[1]));
  requireValue(payloads.length === 1);
  const entries = [...payloads[0][1].matchAll(/\b(registro_alu|anho|semestre|carr_alu|plan_alu|men_alu|modulo)\s*:\s*(['"])(\d{1,15})\2\s*(?=,|$)/g)]
    .map(match => [match[1], match[3]] as const);
  const values = Object.fromEntries(entries);
  requireValue(entries.length === 7 && new Set(entries.map(([key]) => key)).size === 7);
  requireValue(values.registro_alu === program.registration && values.carr_alu === program.code && values.plan_alu === program.plan);
  requireValue(/^\d{4}$/.test(values.anho) && Number(values.anho) >= 1900 && Number(values.anho) <= 2200);
  requireValue(/^[12]$/.test(values.semestre) && /^\d{1,6}$/.test(values.men_alu) && /^\d{1,6}$/.test(values.modulo));
  const expected = {
    registro: program.registration, rut: subject, anho: values.anho, semestre: values.semestre,
    carr_code: program.code, plan_code: program.plan, men_code: values.men_alu,
  };
  for (const [name, expectedValue] of Object.entries(expected)) {
    const inputs = $(`input[name="${name}"]`);
    requireValue(inputs.length > 0 && inputs.toArray().every(input => $(input).attr('value')?.trim() === expectedValue));
  }
  return {
    registration: program.registration, academicYear: Number(values.anho), semester: Number(values.semestre),
    career: program.code, plan: program.plan, mention: values.men_alu, module: values.modulo,
  };
}

export function scheduleRange(now = new Date()) {
  // The calendar requests one local display day, with weekdays represented as resources.
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const nextDay = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return { start: `${day}T00:00:00`, end: `${nextDay}T00:00:00` };
}

export function weeklySchedule(json: string, context: ScheduleContext, anchorDay: string): WeeklySchedule {
  const events: unknown = JSON.parse(json);
  requireValue(Array.isArray(events) && events.length <= 500);
  const days: Record<string, number> = { LU: 1, MA: 2, MI: 3, JU: 4, VI: 5, SA: 6 };
  function plain(value: unknown, max = 200): string {
    requireValue(typeof value === 'string' && value.length <= max * 4);
    const result = load(value, null, false).text().replace(/\s+/g, ' ').trim();
    requireValue(result.length <= max);
    return result;
  }
  function time(value: unknown) {
    requireValue(typeof value === 'string');
    const match = value.match(/^(\d{4}-\d{2}-\d{2})T((?:[01]\d|2[0-3]):[0-5]\d)(?::[0-5]\d)?$/);
    requireValue(match && match[1] === anchorDay);
    return match[2];
  }
  function periodTime(value: unknown) {
    const match = plain(value, 80).match(/^(?:\d+\s*\)\s*)?((?:[01]\d|2[0-3]):[0-5]\d)$/);
    requireValue(match);
    return match[1];
  }
  const classes = events.map(event => {
    requireValue(event && typeof event === 'object' && !Array.isArray(event));
    const item = event as Record<string, unknown>;
    requireValue(item.extendedProps && typeof item.extendedProps === 'object' && !Array.isArray(item.extendedProps));
    const props = item.extendedProps as Record<string, unknown>;
    const dayOfWeek = days[plain(props.dia, 2)];
    requireValue(dayOfWeek && String(item.resourceId) === String(dayOfWeek));
    const startTime = time(item.start), endTime = time(item.end);
    requireValue(endTime > startTime);
    const courseCode = plain(props.asig_codigo, 30), courseName = plain(props.asig_nombre, 500);
    requireValue(/^[A-Z0-9_-]{2,30}$/.test(courseCode) && courseName.length > 0);
    return {
      courseCode, courseName, section: plain(props.seccion, 30), group: plain(props.grupo, 30),
      dayOfWeek, startTime, endTime, periodStart: periodTime(props.per_inicio), periodEnd: periodTime(props.per_fin),
      room: plain(props.sala), building: plain(props.edificio), campus: plain(props.campus),
    };
  });
  return {
    academicYear: context.academicYear, semester: context.semester, mention: context.mention, module: context.module,
    provisional: context.module === '177', timeZone: 'America/Santiago', classes,
  };
}
