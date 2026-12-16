import { strict as assert } from 'node:assert';
import type { Requirements } from '@/types/malla';
import { emptyState } from './planner';
import { courseRelations, courseStatus, nextSemestersAvailability } from './next-semester';
import { getMallaData, mapCurriculum } from './malla-data';
import { mapPrerequisites } from './malla-prerequisites';

import { demoAcademicPeriod, demoStudent } from '@/mocks/malla-student.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { semesters } from '@/mocks/malla.mock';

const blocks = [
  { semester: 1, courses: [{ code: 'A', name: 'Base', credits: 6 }, { code: 'D', name: 'Primero', credits: 6 }, { code: 'M', name: 'Otra mención', credits: 6 }, { code: 'U', name: 'Desconocido', credits: null }] },
  { semester: 2, courses: [{ code: 'T', name: 'En curso', credits: 6 }, { code: 'B', name: 'Segundo', credits: 6 }, { code: 'C', name: 'Condicional', credits: 6 }, { code: 'E', name: 'Futura cadena', credits: 6 }] },
];
const rules: Requirements = { A: { allOf: [] }, D: { allOf: ['A'] }, M: { allOf: ['A'], mention: 'information' }, U: null, T: { allOf: [] }, B: { allOf: [] }, C: { allOf: ['A', 'T'] }, E: { allOf: ['D'] } };
const state = { ...emptyState(), mention: 'software' as const, progress: { A: 'approved' as const, T: 'taking' as const }, selected: ['D'] };
const options = { startYear: 1, startTerm: 1 as const, maxCredits: 30, assumedPassed: ['D', 'T'], assumedFailed: ['T'], creditOverrides: { U: 6 } };
const snapshot = JSON.stringify(state);
const periods = nextSemestersAvailability(state, { year: 2026, term: 2 }, blocks, rules);
assert.deepEqual(periods.map(({ year, term }) => ({ year, term })), [{ year: 2027, term: 1 }, { year: 2027, term: 2 }]);
assert.equal(periods.length, 2);
assert.equal(periods[0].courses.find(({ course }) => course.code === 'D')?.conditional, false);
assert.equal(periods[1].courses.find(({ course }) => course.code === 'C')?.conditional, true);
assert.deepEqual(periods[1].courses.find(({ course }) => course.code === 'C')?.pendingCodes, ['T']);
assert.equal(periods[1].courses.find(({ course }) => course.code === 'B')?.conditional, false);
assert.deepEqual(periods[1].courses.find(({ course }) => course.code === 'B')?.pendingCodes, []);
const alternativeRules: Requirements = { ...rules, C: { allOf: ['A'], anyOf: ['T', 'D'] } };
const alternativePeriods = nextSemestersAvailability(state, { year: 2026, term: 2 }, blocks, alternativeRules);
assert.deepEqual(alternativePeriods[1].courses.find(({ course }) => course.code === 'C')?.pendingCodes, ['T']);
const multipleRules: Requirements = { ...rules, C: { allOf: ['A', 'T'], byMention: { software: ['T', 'B'], information: [] } } };
const multipleState = { ...state, progress: { ...state.progress, B: 'taking' as const } };
const multiplePeriods = nextSemestersAvailability(multipleState, { year: 2026, term: 2 }, blocks, multipleRules);
assert.deepEqual(multiplePeriods[1].courses.find(({ course }) => course.code === 'C')?.pendingCodes, ['T', 'B']);
assert.equal(periods.flatMap(({ courses }) => courses).some(({ course }) => ['M', 'U', 'T', 'E'].includes(course.code)), false);
// El horizonte avanza de manera consecutiva incluso al cambiar el año.
assert.deepEqual(nextSemestersAvailability(state, { year: 2027, term: 1 }, blocks, rules).map(({ year, term }) => ({ year, term })), [{ year: 2027, term: 2 }, { year: 2028, term: 1 }]);
assert.equal(courseStatus('T', state, options, blocks, rules).label, 'En curso');
assert.equal(courseStatus('A', state, options, blocks, rules).label, 'Aprobado');
assert.equal(courseStatus('D', state, options, blocks, rules).label, 'Disponible');
assert.equal(courseStatus('U', state, options, blocks, rules).label, 'Requisitos por confirmar');
assert.equal(courseStatus('C', state, options, blocks, rules).label, 'Faltan prerrequisitos');
assert.equal(courseRelations('A', state, options, blocks, rules).find(({ code }) => code === 'C')?.kind, 'blocked');
// Un ramo adelantado y aprobado sigue en la lista aunque otra base esté pendiente.
const advanced = { ...state, progress: { ...state.progress, C: 'approved' as const } };
assert.deepEqual(courseRelations('A', advanced, options, blocks, rules).find(({ code }) => code === 'C'), {
  code: 'C', kind: 'unlocked', label: 'Ya aprobado',
});
assert.equal(courseRelations('T', state, options, blocks, rules).find(({ code }) => code === 'C')?.kind, 'other-term');
assert.equal(courseRelations('A', state, options, blocks, rules).some(({ code }) => code === 'M'), false);
assert.equal(JSON.stringify(state), snapshot);
const approved = { ...state, progress: { A: 'approved' as const, T: 'approved' as const } };
assert.equal(nextSemestersAvailability(approved, { year: 2026, term: 2 }, blocks, rules)[1].courses.find(({ course }) => course.code === 'C')?.conditional, false);
const failed = { ...state, progress: { A: 'approved' as const, T: 'failed' as const } };
assert.equal(nextSemestersAvailability(failed, { year: 2026, term: 2 }, blocks, rules)[1].courses.some(({ course }) => course.code === 'C'), false);
const byMention: Requirements = { ...rules, D: { allOf: [], byMention: { software: ['A'], information: ['T'] } } };
assert.ok(courseRelations('A', state, options, blocks, byMention).some(({ code }) => code === 'D'));
assert.equal(courseRelations('T', state, options, blocks, byMention).some(({ code }) => code === 'D'), false);
// La fuente de consulta no expone edición ni carga elecciones o supuestos históricos.
const data = getMallaData(demoStudent, demoAcademicPeriod, prerequisites, semesters);
const row = (asig_codigo: string, asig_codigo_prerrec: string, men_codigo = 0) => ({ asig_codigo, asig_codigo_prerrec, men_codigo });
const remote = mapPrerequisites([
  row('INFO1184', 'INFO1120'), row('INFO1184', 'INFO1120'),
  row('INFO1197', 'INFO1120', 1), row('INFO1197', 'INFO1120', 2),
  row('INFO1197', 'INFO1186', 1), row('INFO1197', 'INFO1188', 2),
], { INFO1184: {}, INFO1197: { throughSemester: 9, byMention: true }, INFO1165: {} });
assert.ok(remote);
assert.deepEqual(remote.INFO1184, { allOf: ['INFO1120'] });
assert.deepEqual(remote.INFO1197, {
  throughSemester: 9, allOf: ['INFO1120'], byMention: { information: ['INFO1186'], software: ['INFO1188'] },
});
assert.equal(remote.INFO1165, null);
assert.equal(mapPrerequisites([null], {}), null);
assert.equal(getMallaData(demoStudent, demoAcademicPeriod, remote, semesters).availability[0].courses?.find(({ course }) => course.code === 'INFO1184')?.conditional, false);
assert.deepEqual(data.state.progress, demoStudent.progress);
assert.deepEqual(data.state.selected, []);
assert.equal(data.state.savedPlan, null);
assert.equal('togglePassed' in data, false);
assert.equal('toggleSelected' in data, false);
assert.equal('setCredits' in data, false);
assert.equal('assumedPassed' in data.options, false);
assert.equal('creditOverrides' in data.options, false);
assert.equal(data.availability.length, 2);
const sessionData = mapCurriculum({
  catalog: [
    { code: 'T', name: 'En curso', credits: 6, semester: 1, requirement: { none: true } },
    { code: 'M', name: 'De otra mención', credits: 6, semester: 1, requirement: { mention: 'information' } },
    { code: 'S', name: 'De software', credits: 6, semester: 1, requirement: { mention: 'software' } },
  ],
  prerequisites: [row('M', 'T')],
  mention: null,
  period: { year: 2027, term: 1 },
  scheduledCourses: [{ code: 'T', name: 'En curso' }, { code: 'X', name: 'RAMO FUERA DEL PLAN' }],
});
assert.ok(sessionData);
assert.deepEqual(sessionData.effectiveCatalog.map(({ code }) => code), ['T', 'M', 'S']);
assert.deepEqual(sessionData.taking?.map(({ code, credits }) => ({ code, credits })), [{ code: 'T', credits: 6 }, { code: 'X', credits: null }]);
assert.equal(sessionData.finalGrades, undefined);
assert.equal(courseStatus('A', sessionData.state, sessionData.options, blocks, rules).label, 'Estado por confirmar');
assert.equal(courseStatus('T', sessionData.state, sessionData.options, blocks, rules).label, 'En curso');
assert.deepEqual(sessionData.availability, [{ year: 2027, term: 2, courses: null }, { year: 2028, term: 1, courses: null }]);
const firstSemester = mapCurriculum({
  catalog: [
    { code: 'INFO1120', name: 'Programación I', credits: 6, semester: 1, requirement: { none: true } },
    { code: 'INFO1123', name: 'Programación II', credits: 6, semester: 2, requirement: {} },
    { code: 'ELAC', name: 'Electivo antropológico cristiano', credits: 3, semester: 2, requirement: { none: true } },
    { code: 'INFO1126', name: 'Programación III', credits: 6, semester: 3, requirement: {} },
  ],
  prerequisites: [row('INFO1123', 'INFO1120'), row('INFO1126', 'INFO1123')],
  mention: null,
  period: { year: 2026, term: 1 },
  scheduledCourses: [{ code: 'INFO1120', name: 'Programación I' }],
  finalGrades: {},
});
assert.ok(firstSemester);
assert.deepEqual(firstSemester.state.progress, { INFO1120: 'taking' });
assert.deepEqual(firstSemester.availability[0].courses?.map(({ course, conditional, pendingCodes }) => ({ code: course.code, conditional, pendingCodes })), [
  { code: 'INFO1123', conditional: true, pendingCodes: ['INFO1120'] },
  { code: 'ELAC', conditional: false, pendingCodes: [] },
]);
assert.deepEqual(firstSemester.availability[1].courses, []);
const gradedSession = mapCurriculum({
  catalog: blocks.flatMap(({ semester, courses }) => courses.map(course => ({
    ...course, semester, requirement: { none: true, ...(rules[course.code]?.mention ? { mention: rules[course.code]?.mention } : {}) },
  }))),
  prerequisites: [row('D', 'A')],
  mention: 'software',
  period: { year: 2027, term: 1 },
  scheduledCourses: [{ code: 'T', name: 'En curso' }],
  finalGrades: { A: 4, B: 3.9, M: 7, T: 5 },
});
assert.ok(gradedSession);
assert.deepEqual(gradedSession.finalGrades, { A: 4, B: 3.9 });
assert.deepEqual(gradedSession.state.progress, { T: 'taking', A: 'approved', B: 'failed' });
assert.ok(gradedSession.availability.every(period => period.courses !== null));
const withoutSchedule = getMallaData({ mention: null, progress: {} }, null, rules, blocks, null);
assert.equal(withoutSchedule.taking, null);
assert.deepEqual(withoutSchedule.availability, []);
assert.deepEqual(getMallaData(demoStudent, { year: 2027, term: 1 }, prerequisites, semesters).availability.map(({ year, term }) => ({ year, term })), [{ year: 2027, term: 2 }, { year: 2028, term: 1 }]);
console.log('Malla de consulta: dos períodos consecutivos, condiciones, requisitos y registro sin edición verificados.');

// Los requisitos acumulativos siguen vigentes, pero no son dependencias directas.
for (const mention of ['software', 'information'] as const) {
  const student = { ...data.state, mention };
  for (const course of data.effectiveCatalog) {
    const relations = courseRelations(course.code, student, data.options, semesters, prerequisites);
    assert.ok(relations.every(({ code }) => !prerequisites[code]?.throughSemester), course.code);
  }
  assert.equal(courseStatus('INFO1164', student, data.options, semesters, prerequisites).label, 'Faltan prerrequisitos');
}
assert.ok(courseRelations('INFO1165', data.state, data.options, semesters, prerequisites).some(({ code }) => code === 'INFO1184'));

// Regresión visual: el dorado sustituye la superficie, incluso en pendientes bloqueados.
const { createElement } = await import('react');
const { renderToStaticMarkup } = await import('react-dom/server');
const { CourseCard } = await import('./course-card');
for (const code of ['INFO1167', 'INFO1165', 'INFO1184']) {
  const course = data.effectiveCatalog.find((entry) => entry.code === code)!;
  const markup = renderToStaticMarkup(createElement(CourseCard, {
    course, planner: data, focused: false, dimmed: false,
    relation: { code, kind: 'blocked', label: 'Faltan otros requisitos' },
    onFocus: () => {}, onDetail: () => {},
  }));
  const classes = markup.match(/class="([^"]+)"/)![1];
  assert.equal(markup.includes('Desbloquea'), false);
  assert.ok(classes.includes('bg-uct-malla-desbloqueo-bg'), code);
  assert.equal(/bg-uct-malla-aprobado-bg|bg-uct-malla-curso-bg|bg-uct-border\/70|dark:bg-uct-bg/.test(classes), false, code);
}
console.log('Dorado: reemplaza el fondo de tarjetas aprobadas, en curso y bloqueadas.');

const approvedCourse = gradedSession.effectiveCatalog.find(({ code }) => code === 'A')!;
const cardProps = { course: approvedCourse, planner: gradedSession, dimmed: false, onFocus: () => {}, onDetail: () => {} };
const selectedCard = renderToStaticMarkup(createElement(CourseCard, { ...cardProps, focused: true, desktopDetail: true }));
assert.match(selectedCard, /aria-label="[^"]*Aprobado · Nota final 4\.0"/);
assert.match(selectedCard, /<button[^>]+aria-label="Ver detalle de [^"]+"[^>]+aria-haspopup="dialog"[^>]*>Ver detalle<\/button>/);
assert.doesNotMatch(renderToStaticMarkup(createElement(CourseCard, { ...cardProps, focused: false, desktopDetail: true })), /Ver detalle/);
assert.doesNotMatch(renderToStaticMarkup(createElement(CourseCard, { ...cardProps, focused: true })), /Ver detalle/);
