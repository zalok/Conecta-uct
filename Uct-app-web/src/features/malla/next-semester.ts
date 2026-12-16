import type { Requirements } from '@/types/malla';
import { eligibility, unlockedBy, type PlannerState } from './planner';
import { assumedRouteState, belongsToMention, canTake, nextPlanningPeriods, offeredIn, type SemesterCatalog } from './route-planner';

export type CourseRelation = { code: string; kind: 'unlocked' | 'blocked' | 'other-term'; label: string };
type CourseContext = { startTerm?: 1 | 2; hasHistory?: boolean };

export function pendingCourseRequirements(code: string, state: PlannerState, rules: Requirements) {
  const rule = rules[code];
  const isPending = (prerequisite: string) => state.progress[prerequisite] !== 'approved';
  const mentionRequirements = state.mention ? rule?.byMention?.[state.mention] ?? [] : [];
  const required = [...new Set([...(rule?.allOf ?? []), ...mentionRequirements])].filter(isPending);
  const alternatives = rule?.anyOf?.every((code) => isPending(code) && !required.includes(code))
    ? [...new Set(rule.anyOf)] : [];
  return { required, alternatives };
}

export function pendingAssignmentsLabel(count: number) {
  return count === 1 ? '1 asignatura pendiente' : `${count} asignaturas pendientes`;
}

/** Dos períodos consecutivos; solo la aprobación de lo cursado es condicional. */
export function nextSemestersAvailability(state: PlannerState, currentPeriod: { year: number; term: 1 | 2 }, blocks: SemesterCatalog[], rules: Requirements) {
  const taking = Object.keys(state.progress).filter((code) => state.progress[code] === 'taking');
  const projected = assumedRouteState(state, rules, { startYear: 1, startTerm: 1, maxCredits: 30, assumedPassed: taking }).state;
  const catalog = blocks.flatMap(({ courses }) => courses);
  return nextPlanningPeriods(currentPeriod.year, currentPeriod.term).map(({ year, term }) => ({
    year,
    term,
    courses: catalog.flatMap((course) => {
      if (course.credits === null || !belongsToMention(course.code, state, rules)) return [];
      if (canTake(course.code, state, rules, blocks, term)) return [{ course, conditional: false, pendingCodes: [] }];
      if (canTake(course.code, projected, rules, blocks, term)) {
        const { required, alternatives } = pendingCourseRequirements(course.code, state, rules);
        const pendingCodes = [...new Set([...required, ...alternatives])].filter((code) => projected.progress[code] === 'approved');
        return [{ course, conditional: true, pendingCodes }];
      }
      return [];
    }),
  }));
}
/** Dependencia directa, sin prometer oferta ni ignorar las otras bases. */
export function courseRelations(code: string, state: PlannerState, options: CourseContext, blocks: SemesterCatalog[], rules: Requirements): CourseRelation[] {
  const projected = { ...state.progress, [code]: 'approved' as const };
  const known = new Set(blocks.flatMap(({ courses }) => courses).map((course) => course.code));
  return unlockedBy(code, rules).filter((target) => {
    const rule = rules[target];
    if (rule?.throughSemester) return false;
    const required = [...(rule?.allOf ?? []), ...(rule?.anyOf ?? []), ...(state.mention ? rule?.byMention?.[state.mention] ?? [] : [])];
    return known.has(target) && belongsToMention(target, state, rules) && required.includes(code);
  }).map((target) => {
    if (state.progress[target] === 'approved') return { code: target, kind: 'unlocked', label: 'Ya aprobado' };
    if (options.hasHistory === false) return { code: target, kind: 'blocked', label: 'Requisitos por confirmar' };
    const met = eligibility(target, projected, rules, state.mention) === 'available';
    if (!met) return { code: target, kind: 'blocked', label: 'Faltan otros prerrequisitos' };
    if (options.startTerm && !offeredIn(target, blocks, options.startTerm)) return { code: target, kind: 'other-term', label: 'Otra oferta' };
    return { code: target, kind: 'unlocked', label: 'Requisitos completos al aprobar' };
  });
}

export function courseStatus(code: string, state: PlannerState, options: CourseContext, blocks: SemesterCatalog[], rules: Requirements) {
  if (state.progress[code] === 'approved') return { label: 'Aprobado', kind: 'passed' as const };
  if (state.progress[code] === 'taking') return { label: 'En curso', kind: 'taking' as const };
  if (state.progress[code] === 'failed') return { label: 'Reprobado', kind: 'failed' as const };
  if (options.hasHistory === false) return { label: 'Estado por confirmar', kind: 'pending' as const };
  const requirement = eligibility(code, state.progress, rules, state.mention);
  if (requirement === 'unknown') return { label: 'Requisitos por confirmar', kind: 'blocked' as const };
  if (requirement === 'blocked') return { label: 'Faltan prerrequisitos', kind: 'blocked' as const };
  if (options.startTerm && !offeredIn(code, blocks, options.startTerm)) return { label: 'Otra oferta', kind: 'pending' as const };
  const course = blocks.flatMap(({ courses }) => courses).find((item) => item.code === code);
  if (course?.credits == null) return { label: 'Créditos por confirmar', kind: 'pending' as const };
  return { label: 'Disponible', kind: 'available' as const };
}
