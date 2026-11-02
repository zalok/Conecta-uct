import type { Requirements } from '@/types/malla';
import { eligibility, unlockedBy, type PlannerState } from './planner';
import { assumedRouteState, belongsToMention, canTake, nextPlanningPeriods, offeredIn, type RouteOptions, type SemesterCatalog } from './route-planner';

export type CourseRelation = { code: string; kind: 'unlocked' | 'blocked' | 'other-term'; label: string };

/** Indica dependientes en semestres posteriores al que se está consultando. */
export function laterDependentCodes(relations: CourseRelation[], semester: number, blocks: SemesterCatalog[]) {
  const later = new Set(blocks.filter((block) => block.semester > semester).flatMap(({ courses }) => courses.map(({ code }) => code)));
  return [...new Set(relations.filter(({ code }) => later.has(code)).map(({ code }) => code))];
}

/** Incluye solo los requisitos confirmados de la mención del alumno. */
export function prerequisiteCodes(code: string, state: PlannerState, blocks: SemesterCatalog[], rules: Requirements) {
  const rule = rules[code];
  const codes = new Set([...(rule?.allOf ?? []), ...(rule?.anyOf ?? []), ...(state.mention ? rule?.byMention?.[state.mention] ?? [] : [])]);
  return blocks.flatMap(({ courses }) => courses)
    .filter((course) => codes.has(course.code) && belongsToMention(course.code, state, rules)).map((course) => course.code);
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
      if (canTake(course.code, state, rules, blocks, term)) return [{ course, conditional: false }];
      if (canTake(course.code, projected, rules, blocks, term)) return [{ course, conditional: true }];
      return [];
    }),
  }));
}
/** Dependencia directa, sin prometer oferta ni ignorar las otras bases. */
export function courseRelations(code: string, state: PlannerState, options: RouteOptions, blocks: SemesterCatalog[], rules: Requirements): CourseRelation[] {
  const projected = { ...state.progress, [code]: 'approved' as const };
  const known = new Set(blocks.flatMap(({ courses }) => courses).map((course) => course.code));
  return unlockedBy(code, rules).filter((target) => {
    const rule = rules[target];
    if (rule?.throughSemester) return false;
    const required = [...(rule?.allOf ?? []), ...(rule?.anyOf ?? []), ...(state.mention ? rule?.byMention?.[state.mention] ?? [] : [])];
    return known.has(target) && belongsToMention(target, state, rules) && required.includes(code);
  }).map((target) => {
    const met = eligibility(target, projected, rules, state.mention) === 'available';
    if (!met) return { code: target, kind: 'blocked', label: 'Faltan otros prerrequisitos' };
    if (!offeredIn(target, blocks, options.startTerm)) return { code: target, kind: 'other-term', label: 'Otra oferta' };
    return { code: target, kind: 'unlocked', label: state.progress[target] === 'approved' ? 'Ya aprobado' : 'Requisitos completos al aprobar' };
  });
}

export function courseStatus(code: string, state: PlannerState, options: RouteOptions, blocks: SemesterCatalog[], rules: Requirements) {
  if (state.progress[code] === 'approved') return { label: 'Aprobado', kind: 'passed' as const };
  if (state.progress[code] === 'taking') return { label: 'En curso', kind: 'taking' as const };
  if (state.progress[code] === 'failed') return { label: 'Reprobado', kind: 'failed' as const };
  const requirement = eligibility(code, state.progress, rules, state.mention);
  if (requirement === 'unknown') return { label: 'Requisitos por confirmar', kind: 'blocked' as const };
  if (requirement === 'blocked') return { label: 'Faltan prerrequisitos', kind: 'blocked' as const };
  if (!offeredIn(code, blocks, options.startTerm)) return { label: 'Otra oferta', kind: 'pending' as const };
  const course = blocks.flatMap(({ courses }) => courses).find((item) => item.code === code);
  if (course?.credits == null) return { label: 'Créditos por confirmar', kind: 'pending' as const };
  return { label: 'Disponible', kind: 'available' as const };
}
