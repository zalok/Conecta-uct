export type BlockType = 'clase' | 'prueba' | 'control';

export interface ScheduleBlock {
  id: string;
  type: BlockType;
  courseName: string;
  courseCode: string;
  room: string;
  professor?: string;
  startTime: string; // Formato HH:mm
  endTime: string;   // Formato HH:mm
}

export interface DaySchedule {
  date: string; // ISO string
  blocks: ScheduleBlock[];
}
