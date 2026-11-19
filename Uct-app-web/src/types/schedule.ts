export type BlockType = 'clase' | 'prueba' | 'control';

export interface ScheduleBlock {
  id: string;
  type: BlockType;
  courseName: string;
  courseCode: string;
  room: string;
  building?: string;
  campus?: string;
  section?: string;
  group?: string;
  professor?: string;
  startTime: string; // Formato HH:mm
  endTime: string;   // Formato HH:mm
}

export interface DaySchedule {
  date: string; // ISO string
  blocks: ScheduleBlock[];
}

/** Bloques semanales del portal; horas locales, no fechas de eventos. */
export interface WeeklyScheduleClass {
  courseCode: string;
  courseName: string;
  section: string;
  group: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  periodStart: string;
  periodEnd: string;
  room: string;
  building: string;
  campus: string;
}

export interface WeeklySchedule {
  academicYear: number;
  semester: number;
  mention: string;
  module: string;
  provisional: boolean;
  timeZone: 'America/Santiago';
  classes: WeeklyScheduleClass[];
}
