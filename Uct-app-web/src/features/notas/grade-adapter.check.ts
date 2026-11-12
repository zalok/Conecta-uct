import assert from 'node:assert/strict';
import { calculateCourseAverage, computeAttendanceStats, getTermGradesFromProgram } from './grade-adapter';
import type { AcademicProgram } from '@/features/auth/client';
import { getStudentRecordForSession } from '../malla/cohort-adapter';

// 1. Promedio ponderado con notas parciales
const evals = [
  { date: '17-04-2026', type: 'TRABAJO', grade: 6.5, gradeText: '6.5', percentage: 30, description: 'EV 1' },
  { date: '29-05-2026', type: 'CONTROL', grade: 6.9, gradeText: '6.9', percentage: 30, description: 'EV 2' },
  { date: '26-06-2026', type: 'DISERTACION', grade: 6.0, gradeText: '6.0', percentage: 30, description: 'EV 3' },
  { date: '03-07-2026', type: 'INDIVIDUAL', grade: 6.5, gradeText: '6.5', percentage: 10, description: 'EV 4' },
];
assert.equal(calculateCourseAverage(evals), 6.5, 'Cálculo ponderado debe dar 6.5');

// 2. Evaluaciones vacías o sin calificar
assert.equal(calculateCourseAverage([]), undefined);
assert.equal(calculateCourseAverage([{ date: '', type: '', grade: null, gradeText: '-', percentage: 30, description: '' }]), undefined);

// 3. Cálculo de asistencia
const attendanceRows = [
  ['1', '16-03-2026', '10:20', 'PRESENTE'],
  ['2', '23-03-2026', '10:20', 'PRESENTE'],
  ['3', '30-03-2026', '10:20', 'AUSENTE'],
  ['4', '06-04-2026', '10:20', 'JUSTIFICADO'],
  ['5', '13-04-2026', '10:20', 'NO INGRESADA'],
];
const stats = computeAttendanceStats(attendanceRows);
assert.equal(stats.total, 4, 'Excluir clases no ingresadas');
assert.equal(stats.attended, 3, 'Presente y justificado cuentan como asistidos');
assert.equal(stats.percentage, 75, '3 de 4 = 75%');

// 4. Adaptador de programa académico
const program: AcademicProgram = {
  registration: '9000000005',
  code: '4124',
  name: 'INGENIERIA CIVIL EN INFORMATICA',
  plan: '5',
  admissionYear: 2020,
  status: 'REGULAR',
  courses: [{
    code: 'INFO1196',
    name: 'EVALUACIÓN DE PROYECTOS',
    semester: 1,
    attendance: [{ columns: ['N', 'F', 'H', 'A'], rows: attendanceRows }],
  }],
  grades: [{
    code: 'INFO1196',
    name: 'EVALUACIÓN DE PROYECTOS',
    semester: 1,
    sections: [{
      section: '1',
      teachers: [{ name: 'ISRAEL PALMA', participation: 'TITULAR' }],
      evaluations: evals,
    }],
  }],
  schedule: {
    academicYear: 2026,
    semester: 1,
    mention: '0',
    module: '177',
    provisional: true,
    timeZone: 'America/Santiago',
    classes: [],
  },
};

const term = getTermGradesFromProgram(program);
assert.equal(term.termName, 'Primer Semestre 2026');
assert.equal(term.courses.length, 1);
assert.equal(term.termAverage, 6.5);
assert.equal(term.courses[0].currentAttendance, 75);

// 5. Adaptador de cohorte para Malla
const studentNovato = getStudentRecordForSession({
  user: { id: 'novato', email: 'demoingreso@alu.uct.cl' },
  syncedAt: new Date().toISOString(),
  academics: {
    schemaVersion: 1,
    academicYear: 2026,
    programs: [{ ...program, admissionYear: 2026 }],
  },
});
assert.equal(studentNovato.academicYear, 1);
assert.equal(studentNovato.progress['MAT1184'], 'pending');

const studentTerminal = getStudentRecordForSession({
  user: { id: 'terminal', email: 'demoestudiante@alu.uct.cl' },
  syncedAt: new Date().toISOString(),
  academics: {
    schemaVersion: 1,
    academicYear: 2026,
    programs: [{ ...program, admissionYear: 2020 }],
  },
});
assert.equal(studentTerminal.academicYear, 5);
assert.equal(studentTerminal.progress['MAT1184'], 'approved');
assert.equal(studentTerminal.progress['INFO1196'], 'taking');

console.log('Notas y Adaptador de Cohortes: promedios, asistencias, nulos y cohortes verificados.');
