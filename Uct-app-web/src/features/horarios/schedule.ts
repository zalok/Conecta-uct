import type { WeeklySchedule } from '@/types/schedule';

export const WEEKDAYS = [
  { value: 1, name: 'Lunes', short: 'Lun' },
  { value: 2, name: 'Martes', short: 'Mar' },
  { value: 3, name: 'Miércoles', short: 'Mié' },
  { value: 4, name: 'Jueves', short: 'Jue' },
  { value: 5, name: 'Viernes', short: 'Vie' },
  { value: 6, name: 'Sábado', short: 'Sáb' },
  { value: 7, name: 'Domingo', short: 'Dom' },
] as const;

export function currentScheduleDay(date = new Date()) {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', weekday: 'short' }).format(date);
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday) + 1;
}

export function classesForDay(schedule: WeeklySchedule, day: number) {
  return schedule.classes.filter(block => block.dayOfWeek === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime) || a.courseCode.localeCompare(b.courseCode));
}
