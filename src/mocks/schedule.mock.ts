import { DaySchedule, ScheduleBlock } from '@/types/schedule';

export const mockScheduleBlocks: ScheduleBlock[] = [
  {
    id: '1',
    type: 'clase',
    courseName: 'Ingeniería de Software II',
    courseCode: 'INFO1124',
    room: 'S-204',
    professor: 'Juan Pérez',
    startTime: '08:30',
    endTime: '09:50',
  },
  {
    id: '2',
    type: 'prueba',
    courseName: 'Sistemas Operativos',
    courseCode: 'INFO1125',
    room: 'Lab-3',
    professor: 'María Gómez',
    startTime: '10:00',
    endTime: '11:20',
  },
  {
    id: '3',
    type: 'clase',
    courseName: 'Base de Datos Avanzadas',
    courseCode: 'INFO1126',
    room: 'C-101',
    professor: 'Pedro Soto',
    startTime: '11:30',
    endTime: '12:50',
  },
];

export const mockTodaySchedule: DaySchedule = {
  date: new Date().toISOString(),
  blocks: mockScheduleBlocks,
};
