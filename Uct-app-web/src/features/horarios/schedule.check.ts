import assert from 'node:assert/strict';
import type { WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import { classesForDay, currentScheduleDay, WEEKDAYS } from './schedule';

const block: WeeklyScheduleClass = {
  courseCode: 'DEMO01', courseName: 'Asignatura de ejemplo', section: '1', group: 'A',
  dayOfWeek: 1, startTime: '08:30', endTime: '10:00', periodStart: '', periodEnd: '', room: '', building: '', campus: '',
};
const schedule: WeeklySchedule = {
  academicYear: 2026, semester: 2, mention: '0', module: '177', provisional: true, timeZone: 'America/Santiago',
  classes: [
    { ...block, startTime: '11:00', endTime: '12:00' },
    { ...block, dayOfWeek: 6 },
    { ...block, section: '2' },
    block,
    { ...block, startTime: '09:00', endTime: '10:30' },
  ],
};
const original = structuredClone(schedule);
assert.deepEqual(classesForDay(schedule, 1).map(block => block.startTime), ['08:30', '08:30', '09:00', '11:00']);
assert.equal(classesForDay(schedule, 1).length, 4, 'Conservar secciones y bloques simultáneos');
assert.equal(classesForDay(schedule, 6).length, 1);
assert.deepEqual(classesForDay(schedule, 2), []);
assert.deepEqual(classesForDay({ ...schedule, classes: [] }, 1), []);
assert.deepEqual(schedule, original, 'No modificar la copia de la sesión al ordenar');
assert.deepEqual(WEEKDAYS.map(day => day.value), [1, 2, 3, 4, 5, 6, 7]);
assert.equal(currentScheduleDay(new Date('2026-10-18T02:59:00Z')), 6, 'Sábado en Santiago aunque UTC ya sea domingo');
assert.equal(currentScheduleDay(new Date('2026-10-18T03:00:00Z')), 7, 'Domingo desde medianoche en Santiago');
assert.equal(currentScheduleDay(new Date('2026-10-19T03:00:00Z')), 1, 'Lunes en Santiago');
assert.deepEqual(classesForDay(schedule, 7), []);
console.log('Horarios: días, orden cronológico, secciones, solapamientos, vacíos e inmutabilidad verificados.');
