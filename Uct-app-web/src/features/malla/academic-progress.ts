import type { Course, Requirements, StudentRecord } from '@/types/malla';
import type { PlannerState } from './planner';
import { creditTotal, emptyState } from './planner';
import { defaultRouteOptions, projectRoute } from './route-planner';
import type { ProjectedRoute, RouteOptions, SemesterCatalog } from './route-planner';

/** Vista del expediente independiente de cualquier borrador de simulación. */
export function recordSnapshot(student: StudentRecord, blocks: SemesterCatalog[], rules: Requirements) {
  const state = { ...emptyState(), mention: student.mention, progress: { ...student.progress } };
  const options = defaultRouteOptions(student);
  return { state, options, planningState: state, effectiveCatalog: blocks.flatMap(({ courses }) => courses), route: projectRoute(state, rules, blocks, options), feedback: '' };
}

export function weightedFinalAverage(courses: Course[], progress: PlannerState['progress'], grades: Record<string, number> = {}) {
  const graded = courses.filter((course): course is Course & { credits: number } => course.credits !== null && course.credits > 0 && ['approved', 'failed'].includes(progress[course.code]) && Number.isFinite(grades[course.code]) && grades[course.code] >= 1 && grades[course.code] <= 7);
  const gradedCredits = graded.reduce((sum, course) => sum + course.credits, 0);
  return gradedCredits ? graded.reduce((sum, course) => sum + grades[course.code] * course.credits, 0) / gradedCredits : null;
}

export function academicProgress(state: PlannerState, options: RouteOptions, blocks: SemesterCatalog[], rules: Requirements, route: ProjectedRoute, grades: Record<string, number> = {}) {
  const catalog = blocks.flatMap(({ courses }) => courses).filter(({ code }) => !rules[code]?.mention || rules[code]?.mention === state.mention);
  const passed = new Set(catalog.filter(({ code }) => state.progress[code] === 'approved' || options.assumedPassed?.includes(code)).map(({ code }) => code));
  const currentSemester = (options.startYear - 1) * 2 + options.startTerm;
  const pendingBlocks = blocks.filter(({ courses }) => courses.some(({ code }) => catalog.some((course) => course.code === code) && !passed.has(code)));
  const nominalEnd = Math.max(0, ...blocks.map(({ semester }) => semester));
  const scheduledRemaining = pendingBlocks.length ? Math.max(1, Math.max(...pendingBlocks.map(({ semester }) => semester)) - currentSemester + 1) : 0;
  const remaining = Math.max(scheduledRemaining, route.periods.length);
  const delay = remaining ? Math.max(0, currentSemester + remaining - 1 - nominalEnd) : 0;
  const taking = catalog.filter(({ code }) => state.progress[code] === 'taking');
  const load = creditTotal(taking.map(({ code }) => code), catalog);
  const average = weightedFinalAverage(catalog, state.progress, grades);
  return { passed: passed.size, total: catalog.length, percent: catalog.length ? Math.round(passed.size / catalog.length * 100) : 0, remaining, delay, partial: !route.complete, load, taking: taking.length, average };
}

// Escala orientativa del prototipo; no representa límites institucionales.
export function academicLoad(credits: number) {
  if (credits <= 15) return { label: 'Baja', color: 'bg-uct-primary' };
  if (credits <= 24) return { label: 'Media', color: 'bg-uct-success-text' };
  if (credits <= 30) return { label: 'Alta', color: 'bg-uct-accent' };
  return { label: 'Sobrecarga', color: 'bg-uct-danger-text' };
}
