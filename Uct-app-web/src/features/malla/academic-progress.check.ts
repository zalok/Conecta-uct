import { strict as assert } from 'node:assert';
import { academicLoad, academicProgress, recordSnapshot, weightedFinalAverage } from './academic-progress';
import { canSelect, emptyState } from './planner';
import { assumedRouteState, assumeTakingCourses, belongsToMention, canAssumePassed, canTake, defaultRouteOptions, loadRouteDraft, nextPlanningPeriods, persistRouteDraft, projectRoute, toggleAssumedPassed, type RouteOptions } from './route-planner';
import type { Requirements } from '@/types/malla';
import { demoStudent } from '@/mocks/malla-student.mock';
import { semesters } from '@/mocks/malla.mock';
import { mentionCourses, prerequisites } from '@/mocks/malla-prerequisites.mock';

const blocks = [
  { semester: 1, courses: [{ code: 'A', name: 'Base', credits: 6 }, { code: 'B', name: 'Complemento', credits: 3 }] },
  { semester: 2, courses: [{ code: 'C', name: 'Continuación', credits: 6 }] },
];
const rules: Requirements = { A: { allOf: [] }, B: { allOf: [] }, C: { allOf: ['A'] } };
assert.deepEqual(nextPlanningPeriods(2, 1), [{ year: 2, term: 2 }, { year: 3, term: 1 }]);
assert.deepEqual(nextPlanningPeriods(2, 2), [{ year: 3, term: 1 }, { year: 3, term: 2 }]);
assert.deepEqual(nextPlanningPeriods(2026, 1), [{ year: 2026, term: 2 }, { year: 2027, term: 1 }]);
assert.deepEqual(nextPlanningPeriods(2026, 2), [{ year: 2027, term: 1 }, { year: 2027, term: 2 }]);
// La disponibilidad incluye distintos niveles, sin aprobar selecciones del mismo período.
const planningBlocks = [...blocks, { semester: 5, courses: [{ code: 'D', name: 'Nivel avanzado', credits: 6 }] }];
const planningRules = { ...rules, D: { allOf: [] } };
const planningRecord = { ...emptyState(), selected: ['A'] };
const availableFor = (term: 1 | 2) => planningBlocks.flatMap(({ courses }) => courses).filter(({ code }) => canTake(code, planningRecord, planningRules, planningBlocks, term)).map(({ code }) => code);
assert.deepEqual(availableFor(1), ['A', 'B', 'D']);
assert.deepEqual(availableFor(2), []);
planningRecord.progress.A = 'approved';
assert.deepEqual(availableFor(2), ['C']);
planningRecord.progress.D = 'taking';
assert.deepEqual(availableFor(1), ['B']);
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
const demoCourses = demoRecord.effectiveCatalog.filter(({ code }) => belongsToMention(code, demoRecord.state, prerequisites));
assert.equal(weightedFinalAverage(demoCourses, demoRecord.state.progress, demoStudent.finalGrades)?.toFixed(2), '5.31');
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
// Los ramos en curso pueden aprobarse hipotéticamente, desbloquear y restaurarse al recargar.
const simulation = recordSnapshot(demoStudent, semesters, prerequisites);
const simulationOptions = defaultRouteOptions(demoStudent);
for (const code of ['INFO1165', 'FIS1115', 'INFO1173']) {
  assert.equal(canSelect(code, simulation.state, prerequisites), false);
  assert.equal(canAssumePassed(code, simulation.state, prerequisites), true);
  assert.equal(toggleAssumedPassed(code, simulation.state, prerequisites, simulationOptions).updated, true);
  assert.equal(assumedRouteState(simulation.state, prerequisites, simulationOptions).state.progress[code], 'approved');
  assert.equal(simulation.state.progress[code], 'taking');
}
assert.equal(canSelect('INFO1184', assumedRouteState(simulation.state, prerequisites, simulationOptions).state, prerequisites), true);
assert.equal(toggleAssumedPassed('INFO1184', simulation.state, prerequisites, simulationOptions).updated, true);
let savedDraft = '';
const storage = { getItem: () => savedDraft, setItem: (_key: string, value: string) => { savedDraft = value; } };
assert.equal(persistRouteDraft(storage, simulation.state, simulationOptions), true);
const restoredSimulation = loadRouteDraft(storage, demoStudent, semesters.flatMap(({ courses }) => courses), prerequisites);
assert.deepEqual(restoredSimulation.options.assumedPassed, simulationOptions.assumedPassed);
assert.equal(restoredSimulation.state.progress.INFO1165, 'taking');
const restoredPlanningState = assumedRouteState(restoredSimulation.state, prerequisites, restoredSimulation.options).state;
assert.equal(restoredPlanningState.progress.INFO1184, 'approved');
assert.equal(canTake('INFO1184', restoredPlanningState, prerequisites, semesters, 1), false);
// Sin simular su aprobación, INFO1184 se ofrece en el primer semestre tras aprobar sus bases.
const availableSimulation = { ...simulationOptions, assumedPassed: simulationOptions.assumedPassed!.filter((code) => code !== 'INFO1184') };
assert.equal(canTake('INFO1184', assumedRouteState(simulation.state, prerequisites, availableSimulation).state, prerequisites, semesters, 1), true);
assert.equal(canTake('INFO1184', assumedRouteState(simulation.state, prerequisites, availableSimulation).state, prerequisites, semesters, 2), false);
assert.deepEqual(toggleAssumedPassed('INFO1165', simulation.state, prerequisites, simulationOptions).removed, ['INFO1184']);
assert.equal(assumedRouteState(simulation.state, prerequisites, simulationOptions).state.progress.INFO1165, 'failed');
assert.deepEqual(simulationOptions.assumedFailed, ['INFO1165']);
assert.equal(canTake('INFO1165', assumedRouteState(simulation.state, prerequisites, simulationOptions).state, prerequisites, semesters, 2), true);
assert.equal(persistRouteDraft(storage, simulation.state, simulationOptions), true);
const restoredFailure = loadRouteDraft(storage, demoStudent, semesters.flatMap(({ courses }) => courses), prerequisites);
assert.deepEqual(restoredFailure.options.assumedFailed, ['INFO1165']);
assert.equal(assumedRouteState(restoredFailure.state, prerequisites, restoredFailure.options).state.progress.INFO1165, 'failed');
assert.equal(restoredFailure.state.progress.INFO1165, 'taking');
assert.equal(toggleAssumedPassed('INFO1165', restoredFailure.state, prerequisites, restoredFailure.options).updated, true);
assert.deepEqual(restoredFailure.options.assumedFailed, []);
assert.equal(assumedRouteState(restoredFailure.state, prerequisites, restoredFailure.options).state.progress.INFO1165, 'approved');
assert.equal(canSelect('INFO1184', assumedRouteState(simulation.state, prerequisites, simulationOptions).state, prerequisites), false);
assert.equal(simulation.state.selected.length, 0);
assert.deepEqual(simulation.state.progress, demoStudent.progress);
assert.equal(canAssumePassed('INFO1184', simulation.state, prerequisites), false);
assert.equal(canAssumePassed('NO-EXISTE', simulation.state, prerequisites), false);
assert.equal(canAssumePassed('INFO1101', { ...simulation.state, progress: { INFO1101: 'approved' } }, prerequisites), false);
// La carga conjunta conserva las elecciones y no duplica las aprobaciones simuladas.
const currentOptions = defaultRouteOptions(demoStudent);
const currentRecord = recordSnapshot(demoStudent, semesters, prerequisites);
currentRecord.state.selected = ['INFO1159'];
currentOptions.assumedPassed = ['INFO1108'];
assert.deepEqual(assumeTakingCourses(currentRecord.state, prerequisites, currentOptions).added.sort(), ['FIS1115', 'INFO1165', 'INFO1173']);
assert.ok(currentOptions.assumedPassed.includes('INFO1108'));
assert.deepEqual(currentRecord.state.selected, ['INFO1159']);
assert.deepEqual(currentRecord.state.progress, demoStudent.progress);
assert.deepEqual(assumeTakingCourses(currentRecord.state, prerequisites, currentOptions).added, []);
const blockedOptions = defaultRouteOptions(demoStudent);
assert.deepEqual(assumeTakingCourses({ ...emptyState(), progress: { C: 'taking' } }, rules, blockedOptions).removed, ['C']);
assert.deepEqual(blockedOptions.assumedPassed, []);
// Las dos menciones comparten los ramos comunes y muestran solo sus cuatro tópicos.
for (const mention of ['information', 'software'] as const) {
  const otherMention = mention === 'information' ? 'software' : 'information';
  const visibleCodes = semesters.flatMap(({ courses }) => courses).filter(({ code }) => belongsToMention(code, { mention }, prerequisites)).map(({ code }) => code);
  assert.ok(mentionCourses[mention].every((code) => visibleCodes.includes(code)));
  assert.ok(mentionCourses[otherMention].every((code) => !visibleCodes.includes(code)));
  assert.ok(visibleCodes.includes('INFO1198'));
}
console.log('Progreso académico: cálculos, simulación de ramos en curso, menciones y aislamiento del expediente verificados.');

// Las notas ficticias existen solo para ramos evaluados y respetan el umbral 4.0.
assert.equal(Object.keys(demoStudent.finalGrades ?? {}).length, 38);
for (const course of semesters.flatMap(({ courses }) => courses)) {
  const grade = demoStudent.finalGrades?.[course.code];
  const progress = demoStudent.progress[course.code];
  if (progress === 'approved') assert.ok(grade !== undefined && grade >= 4 && grade <= 7);
  else if (progress === 'failed') assert.ok(grade !== undefined && grade >= 1 && grade < 4);
  else assert.equal(grade, undefined);
}
assert.ok(Object.values(demoStudent.finalGrades ?? {}).includes(4));
assert.ok(Object.values(demoStudent.finalGrades ?? {}).includes(7));
