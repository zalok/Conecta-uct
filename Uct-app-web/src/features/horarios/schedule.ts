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

export function visibleWeekdays(schedule: WeeklySchedule): WeekdayItem[] {
  const hasSaturday = schedule.classes.some(block => block.dayOfWeek === 6);
  const hasSunday = schedule.classes.some(block => block.dayOfWeek === 7);
  return WEEKDAYS.filter(
    day => day.value <= 5 || (day.value === 6 && hasSaturday) || (day.value === 7 && hasSunday),
  );
}

export function scheduleHourBounds(schedule: WeeklySchedule): { startHour: number; endHour: number } {
  if (schedule.classes.length === 0) {
    return { startHour: 8, endHour: 19 };
  }
  let minStart = 24 * 60;
  let maxEnd = 0;
  for (const block of schedule.classes) {
    minStart = Math.min(minStart, timeToMinutes(block.startTime));
    maxEnd = Math.max(maxEnd, timeToMinutes(block.endTime));
  }
  const startHour = Math.max(0, Math.floor(minStart / 60));
  const endHour = Math.min(24, Math.max(startHour + 1, Math.ceil(maxEnd / 60)));
  return { startHour, endHour };
}

function assignClusterColumns(
  items: { block: WeeklyScheduleClass; startMin: number; endMin: number }[],
): PositionedClassBlock[] {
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

export function layoutDayBlocks(blocks: WeeklyScheduleClass[]): PositionedClassBlock[] {
  if (blocks.length === 0) return [];
  const sorted = [...blocks]
    .sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime) ||
        a.endTime.localeCompare(b.endTime) ||
        a.courseCode.localeCompare(b.courseCode) ||
        a.section.localeCompare(b.section) ||
        a.group.localeCompare(b.group),
    )
    .map(block => ({
      block,
      startMin: timeToMinutes(block.startTime),
      endMin: Math.max(timeToMinutes(block.endTime), timeToMinutes(block.startTime) + 1),
    }));

  const result: PositionedClassBlock[] = [];
  let cluster: typeof sorted = [];
  let clusterMaxEnd = -1;

  for (const item of sorted) {
    if (cluster.length > 0 && item.startMin >= clusterMaxEnd) {
      result.push(...assignClusterColumns(cluster));
      cluster = [];
      clusterMaxEnd = -1;
    }
    cluster.push(item);
    clusterMaxEnd = Math.max(clusterMaxEnd, item.endMin);
  }
  if (cluster.length > 0) {
    result.push(...assignClusterColumns(cluster));
  }
  return result;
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
