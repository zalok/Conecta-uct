import assert from 'node:assert/strict';
import type { SolicitudAtencion } from '@/types/atencion';
import type { ScheduleBlock, WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import {
  addDaysToIso,
  calendarVisibleAppointments,
  classesForDay,
  currentSantiagoMinutes,
  currentScheduleDay,
  formatRelativeDuration,
  formatScheduleAsText,
  formatWeekRangeLabel,
  getWeekStartIso,
  layoutDayBlocks,
  layoutDayTimeline,
  resolveLiveDayAgenda,
  scheduleHourBounds,
  timeToMinutes,
  visibleWeekdays,
  weekDatesForGrid,
  WEEKDAYS,
  weekOffsetForIsoDate,
} from './schedule';

const block: WeeklyScheduleClass = {
  courseCode: 'DEMO01',
  courseName: 'Asignatura de ejemplo',
  section: '1',
  group: 'A',
  dayOfWeek: 1,
  startTime: '08:30',
  endTime: '10:00',
  periodStart: '',
  periodEnd: '',
  room: '',
  building: '',
  campus: '',
};
const schedule: WeeklySchedule = {
  academicYear: 2026,
  semester: 2,
  mention: '0',
  module: '177',
  provisional: true,
  timeZone: 'America/Santiago',
  classes: [
    { ...block, startTime: '11:00', endTime: '12:00', room: 'B-202', building: 'Edificio Norte' },
    { ...block, dayOfWeek: 6, courseCode: 'LAB02', courseName: 'Taller Sábado', room: 'Lab 1' },
    { ...block, section: '2' },
    block,
    { ...block, startTime: '09:00', endTime: '10:30', courseCode: 'DEMO02', courseName: 'Cálculo' },
  ],
};

const original = structuredClone(schedule);
assert.deepEqual(
  classesForDay(schedule, 1).map(item => item.startTime),
  ['08:30', '08:30', '09:00', '11:00'],
);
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

// visibleWeekdays
assert.deepEqual(
  visibleWeekdays({ ...schedule, classes: [block] }).map(d => d.value),
  [1, 2, 3, 4, 5, 6],
  'Incluir siempre Lun–Sáb por defecto aunque sábado no tenga clases',
);
assert.deepEqual(
  visibleWeekdays(schedule).map(d => d.value),
  [1, 2, 3, 4, 5, 6],
  'Incluir Lun–Sáb y omitir Domingo vacío',
);
assert.deepEqual(
  visibleWeekdays({ ...schedule, classes: [...schedule.classes, { ...block, dayOfWeek: 7 }] }).map(d => d.value),
  [1, 2, 3, 4, 5, 6, 7],
  'Incluir Domingo solo cuando tiene clases',
);

// scheduleHourBounds
assert.deepEqual(scheduleHourBounds({ ...schedule, classes: [] }), { startHour: 8, endHour: 19 });
assert.deepEqual(scheduleHourBounds(schedule), { startHour: 8, endHour: 12 });
assert.deepEqual(
  scheduleHourBounds({
    ...schedule,
    classes: [{ ...block, startTime: '08:15', endTime: '18:20' }],
  }),
  { startHour: 8, endHour: 19 },
);

// timeToMinutes & currentSantiagoMinutes (America/Santiago UTC-3 en octubre)
assert.equal(timeToMinutes('08:30'), 510);
assert.equal(currentSantiagoMinutes(new Date('2026-10-18T03:00:00Z')), 0, 'Medianoche en Santiago nunca debe ser 24:00');
assert.equal(currentSantiagoMinutes(new Date('2026-10-18T03:15:00Z')), 15);
assert.equal(currentSantiagoMinutes(new Date('2026-10-19T12:45:00Z')), 9 * 60 + 45);

// layoutDayBlocks
const positionedMonday = layoutDayBlocks(classesForDay(schedule, 1));
assert.equal(positionedMonday.length, 4, 'Preservar todos los bloques en el layout');
const clusterMorning = positionedMonday.slice(0, 3);
assert.ok(clusterMorning.every(item => item.colCount === 3), '3 bloques solapados simultáneamente usan 3 columnas');
assert.deepEqual(clusterMorning.map(item => item.colIndex), [0, 1, 2]);
const isolatedLate = positionedMonday[3];
assert.equal(isolatedLate.colCount, 1);
assert.equal(isolatedLate.colIndex, 0);

const chainOverlap: WeeklyScheduleClass[] = [
  { ...block, courseCode: 'A', startTime: '08:00', endTime: '09:30' },
  { ...block, courseCode: 'B', startTime: '09:00', endTime: '11:00' },
  { ...block, courseCode: 'C', startTime: '10:00', endTime: '11:30' },
];
const positionedChain = layoutDayBlocks(chainOverlap);
assert.ok(positionedChain.every(item => item.colCount === 2), 'A y C reutilizan columna 0 cuando B los enlaza');
assert.deepEqual(positionedChain.map(item => item.colIndex), [0, 1, 0]);

// resolveLiveDayAgenda
const liveBlocks: ScheduleBlock[] = [
  { id: '1', type: 'clase', courseCode: 'C1', courseName: 'Redes', room: 'A1', startTime: '08:30', endTime: '10:00' },
  { id: '2', type: 'clase', courseCode: 'C2', courseName: 'Taller Paralelo', room: 'A2', startTime: '08:45', endTime: '10:00' },
  { id: '3', type: 'clase', courseCode: 'C3', courseName: 'Base de Datos', room: '', startTime: '11:00', endTime: '12:30' },
];

assert.equal(resolveLiveDayAgenda([], 500).status, 'empty');

const beforeFirst = resolveLiveDayAgenda(liveBlocks, 8 * 60 + 5);
assert.equal(beforeFirst.status, 'upcoming');
assert.equal(beforeFirst.activeBlock?.id, '1');
assert.equal(beforeFirst.remainingMinutes, 25);
assert.equal(beforeFirst.upcomingBlocks.length, 2);
assert.equal(beforeFirst.completedBlocks.length, 0);

const duringSimultaneous = resolveLiveDayAgenda(liveBlocks, 9 * 60 + 10);
assert.equal(duringSimultaneous.status, 'in-progress');
assert.equal(duringSimultaneous.activeBlock?.id, '1');
assert.equal(duringSimultaneous.remainingMinutes, 50);
assert.deepEqual(duringSimultaneous.upcomingBlocks.map(b => b.id), ['2', '3']);

const betweenClasses = resolveLiveDayAgenda(liveBlocks, 10 * 60 + 15);
assert.equal(betweenClasses.status, 'upcoming');
assert.equal(betweenClasses.activeBlock?.id, '3');
assert.equal(betweenClasses.remainingMinutes, 45);
assert.equal(betweenClasses.completedBlocks.length, 2);

const afterLast = resolveLiveDayAgenda(liveBlocks, 13 * 60);
assert.equal(afterLast.status, 'finished');
assert.equal(afterLast.activeBlock, null);
assert.equal(afterLast.completedBlocks.length, 3);

// formatRelativeDuration & formatScheduleAsText
assert.equal(formatRelativeDuration(25, 'until-start'), 'En 25 min');
assert.equal(formatRelativeDuration(80, 'until-start'), 'En 1 h 20 min');
assert.equal(formatRelativeDuration(120, 'until-end'), 'Termina en 2 h');
assert.equal(formatRelativeDuration(0, 'until-start'), 'Ahora');

const exportedText = formatScheduleAsText(schedule, 'Ingeniería Civil Informática');
assert.ok(exportedText.includes('Ingeniería Civil Informática'));
assert.ok(exportedText.includes('2° semestre 2026 (Provisional)'));
assert.ok(exportedText.includes('Sala B-202 · Edificio Norte'));
assert.ok(exportedText.includes('Sala no informada'));
assert.ok(exportedText.includes('Sábado'));
assert.ok(!exportedText.includes('Domingo'));

// Navegación semanal y citas docentes en el calendario
assert.equal(getWeekStartIso('2026-11-24', 0), '2026-11-23');
assert.equal(getWeekStartIso('2026-11-29', 0), '2026-11-23', 'Domingo pertenece a su misma semana Lun–Dom');
assert.equal(getWeekStartIso('2026-11-24', 1), '2026-11-30');
assert.equal(addDaysToIso('2026-11-23', 4), '2026-11-27');
assert.equal(weekOffsetForIsoDate('2026-11-24', '2026-12-04'), 1);
assert.equal(weekOffsetForIsoDate('2026-11-24', '2026-11-27'), 0);
assert.ok(formatWeekRangeLabel('2026-11-23', 6).includes('23'));
assert.ok(formatWeekRangeLabel('2026-11-30', 6).includes('30'));

const gridDays = weekDatesForGrid('2026-11-23', WEEKDAYS.slice(0, 6));
assert.equal(gridDays[4].isoDate, '2026-11-27');
assert.equal(gridDays[4].dayNumber, '27');

assert.deepEqual(
  scheduleHourBounds(schedule, [{ startTime: '19:30', endTime: '20:00' }]),
  { startHour: 8, endHour: 20 },
  'El rango horario incluye citas fuera de las horas de clase'
);

const sampleAppts: SolicitudAtencion[] = [
  {
    id: 'appt-1',
    docenteId: 'doc-test-01',
    docenteNombre: 'Mg. Docente Demo',
    docenteCargo: 'Profesor',
    unidadAcademica: 'Informática',
    bloqueId: 'gcal-1',
    fechaTexto: 'Viernes 27 nov',
    horarioTexto: '16:00 - 16:30 hrs',
    modalidad: 'Presencial',
    motivo: 'Revisión proyecto',
    creadaEn: '24 nov 2026',
    estado: 'Pendiente en Google',
    fechaIso: '2026-11-27',
    horaInicio: '16:00',
    horaFin: '16:30',
  },
  {
    id: 'appt-2',
    docenteId: 'doc-01',
    docenteNombre: 'Dr. Docente Ejemplo 1',
    docenteCargo: 'Jefatura de Carrera',
    unidadAcademica: 'Informática',
    bloqueId: 'blk-01',
    fechaTexto: 'Jueves 26 nov',
    horarioTexto: '10:00 - 10:30 hrs',
    modalidad: 'Presencial',
    motivo: 'Cancelada',
    creadaEn: '24 nov 2026',
    estado: 'Cancelada',
    fechaIso: '2026-11-26',
    horaInicio: '10:00',
    horaFin: '10:30',
  },
  {
    id: 'appt-3',
    docenteId: 'doc-01',
    docenteNombre: 'Dr. Docente Ejemplo 1',
    docenteCargo: 'Jefatura de Carrera',
    unidadAcademica: 'Informática',
    bloqueId: 'blk-02',
    fechaTexto: 'Miércoles 18 nov',
    horarioTexto: '10:00 - 10:30 hrs',
    modalidad: 'Presencial',
    motivo: 'Consulta concluida',
    creadaEn: '15 nov 2026',
    estado: 'Realizada',
    fechaIso: '2026-11-18',
    horaInicio: '10:00',
    horaFin: '10:30',
  },
];

assert.deepEqual(
  calendarVisibleAppointments(sampleAppts).map(item => item.id),
  ['appt-1', 'appt-3'],
  'Solo mostrar citas activas o realizadas en el calendario'
);

const mixedTimeline = layoutDayTimeline([
  { id: 'class-1', startMin: 15 * 60 + 30, endMin: 17 * 60, sortKey: '0-class' },
  { id: 'appt-1', startMin: 16 * 60, endMin: 16 * 60 + 30, sortKey: '1-appt' },
]);
assert.equal(mixedTimeline.length, 2);
assert.ok(mixedTimeline.every(item => item.colCount === 2), 'Cita solapada con clase usa columnas separadas');

console.log('Horarios: calendario, solapes, agenda en vivo, citas, texto y Santiago clock verificados.');
