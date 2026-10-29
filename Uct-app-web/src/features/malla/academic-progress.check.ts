import { strict as assert } from 'node:assert';
import { academicLoad, academicProgress, recordSnapshot } from './academic-progress';
import { emptyState } from './planner';
import { projectRoute, type RouteOptions } from './route-planner';
import type { Requirements } from '@/types/malla';
import { demoStudent } from '@/mocks/malla-student.mock';
import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';

const blocks = [
  { semester: 1, courses: [{ code: 'A', name: 'Base', credits: 6 }, { code: 'B', name: 'Complemento', credits: 3 }] },
  { semester: 2, courses: [{ code: 'C', name: 'Continuación', credits: 6 }] },
];
const rules: Requirements = { A: { allOf: [] }, B: { allOf: [] }, C: { allOf: ['A'] } };
const state = emptyState();
const options: RouteOptions = { startYear: 1, startTerm: 1, maxCredits: 30 };
const summarize = () => academicProgress(state, options, blocks, rules, projectRoute(state, rules, blocks, options), { A: 6, B: 4 });
assert.equal(summarize().percent, 0);
assert.equal(summarize().average, null);
assert.equal(summarize().load.total, 0);
const delayed = summarize(); // Sin selección se pierde la oferta impar, y C debe esperar la siguiente par.
assert.equal(delayed.remaining, 4);
assert.equal(delayed.delay, 2);
state.selected = ['A', 'B'];
assert.equal(summarize().remaining, 2);
assert.equal(summarize().delay, 0);
assert.equal(summarize().load.total, 0); // Planificar no equivale a cursar.
state.progress = { A: 'approved', B: 'failed', C: 'taking' };
assert.equal(summarize().load.total, 6);
assert.equal(summarize().percent, 33);
assert.ok(Math.abs(summarize().average! - 16 / 3) < 0.00001);
options.assumedPassed = ['B'];
assert.equal(summarize().percent, 67);
assert.equal(state.progress.B, 'failed');
const unknown = academicProgress(state, options, [{ semester: 1, courses: [{ code: 'C', name: 'Sin SCT', credits: null }] }], rules, { periods: [], remaining: ['C'], complete: false });
assert.equal(unknown.load.partial, true);
assert.equal(unknown.partial, true);
assert.deepEqual([0, 15, 16, 24, 25, 30, 31].map((credits) => academicLoad(credits).label), ['Baja', 'Baja', 'Media', 'Media', 'Alta', 'Alta', 'Sobrecarga']);
options.startYear = 3;
options.assumedPassed = [];
state.progress = { A: 'approved', B: 'approved', C: 'approved' };
assert.equal(summarize().remaining, 0);
assert.equal(summarize().percent, 100);
assert.equal(summarize().delay, 0);
const student = { id: 'record-check', mention: 'software' as const, academicYear: 1, progress: { A: 'approved' as const, B: 'failed' as const, C: 'taking' as const } };
const record = recordSnapshot(student, blocks, rules);
assert.equal(JSON.stringify(record.state.progress), JSON.stringify(student.progress));
assert.equal(record.state.selected.length, 0);
assert.equal(record.options.assumedPassed?.length, 0);
assert.equal(record.options.creditOverrides, undefined);
record.state.progress.B = 'approved';
record.state.selected.push('B');
record.options.assumedPassed!.push('C');
const freshRecord = recordSnapshot(student, blocks, rules);
assert.equal(freshRecord.state.progress.B, 'failed');
assert.deepEqual(freshRecord.state.selected, []);
assert.deepEqual(freshRecord.options.assumedPassed, []);
assert.equal(Object.values(demoStudent.progress).filter((status) => status === 'approved').length, 36);
assert.deepEqual(Object.keys(demoStudent.progress).filter((code) => demoStudent.progress[code] === 'failed').sort(), ['INFO1108', 'INFO1159']);
assert.deepEqual(Object.keys(demoStudent.progress).filter((code) => demoStudent.progress[code] === 'taking').sort(), ['FIS1115', 'INFO1165', 'INFO1173']);
assert.ok(Object.keys(demoStudent.progress).every((code) => semesters.some(({ courses }) => courses.some((course) => course.code === code))));
const demoRecord = recordSnapshot(demoStudent, semesters, prerequisites);
assert.equal(academicProgress(demoRecord.state, demoRecord.options, semesters, prerequisites, demoRecord.route).load.total, 13);
// La selección de Robótica no satisface Aseguramiento dentro del mismo período.
const roboticsState = emptyState();
roboticsState.mention = 'software';
roboticsState.progress = Object.fromEntries(semesters.flatMap(({ courses }) => courses.map(({ code }) => [code, 'approved' as const])));
roboticsState.progress.INFO1167 = 'pending';
roboticsState.progress.INFO1168 = 'pending';
roboticsState.selected = ['INFO1167', 'INFO1168'];
const roboticsRoute = projectRoute(roboticsState, prerequisites, semesters, { startYear: 4, startTerm: 1, maxCredits: 30 });
assert.deepEqual(roboticsRoute.periods.map(({ year, term, codes }) => ({ year, term, codes })), [
  { year: 4, term: 1, codes: ['INFO1167'] },
  { year: 4, term: 2, codes: [] },
  { year: 5, term: 1, codes: ['INFO1168'] },
]);
assert.equal(roboticsRoute.complete, true);
console.log('Progreso académico: cálculos, estados de referencia y aislamiento del expediente verificados.');
