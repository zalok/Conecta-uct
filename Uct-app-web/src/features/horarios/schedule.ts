import type { EstadoSolicitud, SolicitudAtencion } from '@/types/atencion';
import type { ScheduleBlock, WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';

export const WEEKDAYS = [
  { value: 1, name: 'Lunes', short: 'Lun' },
  { value: 2, name: 'Martes', short: 'Mar' },
  { value: 3, name: 'Miércoles', short: 'Mié' },
  { value: 4, name: 'Jueves', short: 'Jue' },
  { value: 5, name: 'Viernes', short: 'Vie' },
  { value: 6, name: 'Sábado', short: 'Sáb' },
  { value: 7, name: 'Domingo', short: 'Dom' },
] as const;

export type WeekdayItem = (typeof WEEKDAYS)[number];

export interface PositionedClassBlock {
  block: WeeklyScheduleClass;
  startMin: number;
  endMin: number;
  colIndex: number;
  colCount: number;
}

export interface TimelineRange {
  startMin: number;
  endMin: number;
  sortKey: string;
}

export type PositionedTimelineItem<T extends TimelineRange> = T & {
  colIndex: number;
  colCount: number;
};

export type WeekDayColumn = WeekdayItem & {
  isoDate: string;
  dayNumber: string;
  shortMonth: string;
};

export interface LiveDayAgenda {
  status: 'empty' | 'in-progress' | 'upcoming' | 'finished';
  activeBlock: ScheduleBlock | null;
  remainingMinutes: number | null;
  upcomingBlocks: ScheduleBlock[];
  completedBlocks: ScheduleBlock[];
}

export function currentScheduleDay(date = new Date()): number {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Santiago',
    weekday: 'short',
  }).format(date);
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday) + 1;
}

export function timeToMinutes(hhmm: string): number {
  const [hoursRaw, minutesRaw] = hhmm.split(':');
  const hours = Number(hoursRaw);
  const minutes = Number(minutesRaw);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

export function currentSantiagoMinutes(date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const hour = Number(parts.find(part => part.type === 'hour')?.value ?? '0') % 24;
  const minute = Number(parts.find(part => part.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

export function santiagoIsoDate(date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatSantiagoDateLabel(isoDate: string): string {
  const anchor = new Date(`${isoDate}T12:00:00Z`);
  const formatted = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(anchor);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getSantiagoClockKey(date = new Date()): string {
  return `${santiagoIsoDate(date)}|${currentScheduleDay(date)}|${currentSantiagoMinutes(date)}`;
}

export function parseSantiagoClockKey(key: string | null) {
  if (!key) return null;
  const [isoDate, dayRaw, minRaw] = key.split('|');
  const dayOfWeek = Number(dayRaw);
  const nowMinutes = Number(minRaw);
  if (!isoDate || !Number.isFinite(dayOfWeek) || !Number.isFinite(nowMinutes)) return null;
  return {
    isoDate,
    dayOfWeek,
    nowMinutes,
    dateLabel: formatSantiagoDateLabel(isoDate),
  };
}

const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;
let visibilityAttached = false;

function notifyClockListeners() {
  clockListeners.forEach(listener => listener());
}

export function subscribeSantiagoClock(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  clockListeners.add(listener);
  if (!clockTimer) {
    clockTimer = setInterval(notifyClockListeners, 15_000);
  }
  if (!visibilityAttached && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', notifyClockListeners);
    visibilityAttached = true;
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0) {
      if (clockTimer) {
        clearInterval(clockTimer);
        clockTimer = null;
      }
      if (visibilityAttached && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', notifyClockListeners);
        visibilityAttached = false;
      }
    }
  };
}

export function classesForDay(schedule: WeeklySchedule, day: number): WeeklyScheduleClass[] {
  return schedule.classes
    .filter(block => block.dayOfWeek === day)
    .sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime) ||
        a.endTime.localeCompare(b.endTime) ||
        a.courseCode.localeCompare(b.courseCode) ||
        a.section.localeCompare(b.section) ||
        a.group.localeCompare(b.group),
    );
}

export function visibleWeekdays(
  schedule: WeeklySchedule,
  includeSunday = false
): WeekdayItem[] {
  const hasSunday =
    includeSunday || schedule.classes.some(block => block.dayOfWeek === 7);
  return WEEKDAYS.filter(day => day.value <= 6 || (day.value === 7 && hasSunday));
}

export function scheduleHourBounds(
  schedule: WeeklySchedule,
  extraRanges: readonly { startTime: string; endTime: string }[] = []
): { startHour: number; endHour: number } {
  const ranges = [
    ...schedule.classes.map(block => ({
      startTime: block.startTime,
      endTime: block.endTime,
    })),
    ...extraRanges,
  ];
  if (ranges.length === 0) {
    return { startHour: 8, endHour: 19 };
  }
  let minStart = 24 * 60;
  let maxEnd = 0;
  for (const range of ranges) {
    minStart = Math.min(minStart, timeToMinutes(range.startTime));
    maxEnd = Math.max(maxEnd, timeToMinutes(range.endTime));
  }
  const startHour = Math.max(0, Math.floor(minStart / 60));
  const endHour = Math.min(24, Math.max(startHour + 1, Math.ceil(maxEnd / 60)));
  return { startHour, endHour };
}

function assignTimelineColumns<T extends TimelineRange>(
  items: readonly T[]
): PositionedTimelineItem<T>[] {
  const colEnds: number[] = [];
  const placed = items.map(item => {
    let colIndex = colEnds.findIndex(colEnd => colEnd <= item.startMin);
    if (colIndex === -1) {
      colIndex = colEnds.length;
      colEnds.push(item.endMin);
    } else {
      colEnds[colIndex] = item.endMin;
    }
    return { ...item, colIndex };
  });
  const colCount = Math.max(1, colEnds.length);
  return placed.map(item => ({ ...item, colCount }));
}

export function layoutDayTimeline<T extends TimelineRange>(
  items: readonly T[]
): PositionedTimelineItem<T>[] {
  if (items.length === 0) return [];
  const sorted = [...items]
    .sort(
      (a, b) =>
        a.startMin - b.startMin ||
        a.endMin - b.endMin ||
        a.sortKey.localeCompare(b.sortKey)
    )
    .map(item => ({
      ...item,
      endMin: Math.max(item.endMin, item.startMin + 1),
    }));

  const result: PositionedTimelineItem<T>[] = [];
  let cluster: typeof sorted = [];
  let clusterMaxEnd = -1;

  for (const item of sorted) {
    if (cluster.length > 0 && item.startMin >= clusterMaxEnd) {
      result.push(...assignTimelineColumns(cluster));
      cluster = [];
      clusterMaxEnd = -1;
    }
    cluster.push(item);
    clusterMaxEnd = Math.max(clusterMaxEnd, item.endMin);
  }
  if (cluster.length > 0) {
    result.push(...assignTimelineColumns(cluster));
  }
  return result;
}

export function layoutDayBlocks(blocks: WeeklyScheduleClass[]): PositionedClassBlock[] {
  return layoutDayTimeline(
    blocks.map(block => ({
      block,
      startMin: timeToMinutes(block.startTime),
      endMin: timeToMinutes(block.endTime),
      sortKey: `${block.startTime}|${block.endTime}|${block.courseCode}|${block.section}|${block.group}`,
    }))
  );
}

function parseIsoDateUtc(isoDate: string): number | null {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isFinite(ms) ? ms : null;
}

export function addDaysToIso(isoDate: string, days: number): string {
  const ms = parseIsoDateUtc(isoDate);
  if (ms === null) return isoDate;
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

export function getWeekStartIso(anchorIsoDate: string, weekOffset = 0): string {
  const ms = parseIsoDateUtc(anchorIsoDate);
  if (ms === null) return anchorIsoDate;
  const utcDay = new Date(ms).getUTCDay();
  const diffFromMonday = utcDay === 0 ? 6 : utcDay - 1;
  const mondayMs =
    ms - diffFromMonday * 86_400_000 + weekOffset * 7 * 86_400_000;
  return new Date(mondayMs).toISOString().slice(0, 10);
}

export function weekOffsetForIsoDate(
  anchorIsoDate: string,
  targetIsoDate: string
): number {
  const anchorMonday = parseIsoDateUtc(getWeekStartIso(anchorIsoDate, 0));
  const targetMonday = parseIsoDateUtc(getWeekStartIso(targetIsoDate, 0));
  if (anchorMonday === null || targetMonday === null) return 0;
  return Math.round((targetMonday - anchorMonday) / (7 * 86_400_000));
}

export function weekDatesForGrid(
  weekStartIso: string,
  days: readonly WeekdayItem[]
): WeekDayColumn[] {
  const startMs = parseIsoDateUtc(weekStartIso);
  return days.map(day => {
    if (startMs === null) {
      return { ...day, isoDate: '', dayNumber: '', shortMonth: '' };
    }
    const isoDate = addDaysToIso(weekStartIso, day.value - 1);
    const [, , dayRaw] = isoDate.split('-');
    const anchor = new Date(`${isoDate}T12:00:00Z`);
    const shortMonth = new Intl.DateTimeFormat('es-CL', {
      timeZone: 'UTC',
      month: 'short',
    })
      .format(anchor)
      .replace('.', '');
    return {
      ...day,
      isoDate,
      dayNumber: String(Number(dayRaw || '0')),
      shortMonth,
    };
  });
}

export function formatWeekRangeLabel(
  weekStartIso: string,
  lastDayValue = 6
): string {
  if (parseIsoDateUtc(weekStartIso) === null) return 'Semana actual';
  const start = new Date(`${weekStartIso}T12:00:00Z`);
  const endIso = addDaysToIso(weekStartIso, Math.max(0, lastDayValue - 1));
  const end = new Date(`${endIso}T12:00:00Z`);
  const fmtMonth = (date: Date) =>
    new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', month: 'short' })
      .format(date)
      .replace('.', '');
  if (start.getUTCMonth() === end.getUTCMonth()) {
    return `${start.getUTCDate()}–${end.getUTCDate()} ${fmtMonth(end)} ${end.getUTCFullYear()}`;
  }
  return `${start.getUTCDate()} ${fmtMonth(start)} – ${end.getUTCDate()} ${fmtMonth(end)} ${end.getUTCFullYear()}`;
}

const CALENDAR_APPOINTMENT_STATES = new Set<EstadoSolicitud>([
  'Pendiente en Google',
  'Registrada localmente',
  'Enviada',
  'Confirmada',
  'Reprogramada por docente',
  'Realizada',
]);

export function calendarVisibleAppointments(
  solicitudes: readonly SolicitudAtencion[]
): SolicitudAtencion[] {
  return solicitudes.filter(
    req =>
      CALENDAR_APPOINTMENT_STATES.has(req.estado) &&
      Boolean(req.fechaIso) &&
      Boolean(req.horaInicio) &&
      Boolean(req.horaFin) &&
      timeToMinutes(req.horaFin!) > timeToMinutes(req.horaInicio!)
  );
}

export function resolveLiveDayAgenda(blocks: ScheduleBlock[], nowMinutes: number): LiveDayAgenda {
  if (blocks.length === 0) {
    return {
      status: 'empty',
      activeBlock: null,
      remainingMinutes: null,
      upcomingBlocks: [],
      completedBlocks: [],
    };
  }

  const sorted = [...blocks].sort(
    (a, b) =>
      a.startTime.localeCompare(b.startTime) ||
      a.endTime.localeCompare(b.endTime) ||
      a.courseCode.localeCompare(b.courseCode),
  );

  const completedBlocks: ScheduleBlock[] = [];
  const inProgress: ScheduleBlock[] = [];
  const future: ScheduleBlock[] = [];

  for (const block of sorted) {
    const startMin = timeToMinutes(block.startTime);
    const endMin = timeToMinutes(block.endTime);
    if (endMin <= nowMinutes) {
      completedBlocks.push(block);
    } else if (startMin <= nowMinutes) {
      inProgress.push(block);
    } else {
      future.push(block);
    }
  }

  if (inProgress.length > 0) {
    const activeBlock = inProgress[0];
    return {
      status: 'in-progress',
      activeBlock,
      remainingMinutes: Math.max(1, timeToMinutes(activeBlock.endTime) - nowMinutes),
      upcomingBlocks: [...inProgress.slice(1), ...future],
      completedBlocks,
    };
  }

  if (future.length > 0) {
    const activeBlock = future[0];
    return {
      status: 'upcoming',
      activeBlock,
      remainingMinutes: Math.max(0, timeToMinutes(activeBlock.startTime) - nowMinutes),
      upcomingBlocks: future.slice(1),
      completedBlocks,
    };
  }

  return {
    status: 'finished',
    activeBlock: null,
    remainingMinutes: null,
    upcomingBlocks: [],
    completedBlocks: sorted,
  };
}

export function formatRelativeDuration(minutes: number, mode: 'until-start' | 'until-end'): string {
  if (minutes <= 0) return 'Ahora';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const span = hours > 0 ? (mins > 0 ? `${hours} h ${mins} min` : `${hours} h`) : `${mins} min`;
  return mode === 'until-end' ? `Termina en ${span}` : `En ${span}`;
}

export function formatScheduleAsText(schedule: WeeklySchedule, programName?: string): string {
  const lines = [
    `Horario semanal${programName ? ` · ${programName}` : ''}`,
    `${schedule.semester}° semestre ${schedule.academicYear}${schedule.provisional ? ' (Provisional)' : ''}`,
  ];

  for (const day of visibleWeekdays(schedule)) {
    const blocks = classesForDay(schedule, day.value);
    if (blocks.length === 0) continue;
    lines.push('', day.name);
    for (const block of blocks) {
      const room = block.room.trim();
      const building = block.building.trim();
      const location = room
        ? [`Sala ${room}`, building].filter(Boolean).join(' · ')
        : 'Sala no informada';
      lines.push(`• ${block.startTime}–${block.endTime} · ${block.courseName} (${block.courseCode}) — ${location}`);
    }
  }

  return lines.join('\n');
}
