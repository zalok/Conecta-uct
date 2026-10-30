import { canApprove, canSelect, creditTotal, eligibility, emptyState, restoreState } from './planner';
import type { PlannerState, StoragePort } from './planner';
import type { Course } from '@/types/malla';
import type { Requirements } from '@/types/malla';
import type { StudentRecord } from '@/types/malla';

export interface SemesterCatalog { semester: number; courses: Course[]; }
export interface RouteOptions { startYear: number; startTerm: 1 | 2; maxCredits: number; creditOverrides?: Record<string, number>; futureSelected?: string[]; assumedPassed?: string[]; assumedFailed?: string[]; }
export interface Recommendation {
  code: string;
  immediate: string[];
  downstream: number;
  chain: number;
  overdue: boolean;
}
export interface RoutePeriod { year: number; term: 1 | 2; codes: string[]; credits: number; }
export interface ProjectedRoute { periods: RoutePeriod[]; remaining: string[]; complete: boolean; }
export const ROUTE_STORAGE_KEY = 'uct.curriculum.route.v2';
export const defaultRouteOptions = (student: StudentRecord): RouteOptions => ({ startYear: student.academicYear, startTerm: 1, maxCredits: 30, assumedPassed: [] });

export function nextPlanningPeriods(year: number, term: 1 | 2) {
  return term === 1
    ? [{ year, term: 2 as const }, { year: year + 1, term: 1 as const }]
    : [{ year: year + 1, term: 1 as const }, { year: year + 1, term: 2 as const }];
}

/** Simular una aprobación admite ramos en curso; seleccionarlos para cursar, no. */
export function canAssumePassed(code: string, state: PlannerState, rules: Requirements): boolean {
  return state.progress[code] !== 'approved' && canApprove(code, state, rules);
}

/** Ramos pasados hipotéticamente, separados de la carga que se desea cursar. */
export function assumedRouteState(state: PlannerState, rules: Requirements, options: RouteOptions) {
  const simulated = { ...state, progress: { ...state.progress } };
  for (const code of options.assumedFailed ?? []) {
    if (state.progress[code] === 'taking') simulated.progress[code] = 'failed';
  }
  const valid = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const code of options.assumedPassed ?? []) {
      if (valid.has(code) || !canAssumePassed(code, simulated, rules)) continue;
      simulated.progress[code] = 'approved'; valid.add(code); changed = true;
    }
  }
  return { state: simulated, valid: [...valid], removed: (options.assumedPassed ?? []).filter((code) => !valid.has(code)) };
}

export function toggleAssumedPassed(code: string, state: PlannerState, rules: Requirements, options: RouteOptions) {
  const before = options.assumedPassed ?? [];
  const removing = before.includes(code);
  if (!removing && !canAssumePassed(code, assumedRouteState(state, rules, options).state, rules)) return { updated: false, removed: [] as string[] };
  options.assumedPassed = removing ? before.filter((item) => item !== code) : [...before, code];
  const failed = (options.assumedFailed ?? []).filter((item) => item !== code);
  options.assumedFailed = removing && state.progress[code] === 'taking' ? [...failed, code] : failed;
  const reconciled = assumedRouteState(state, rules, options);
  options.assumedPassed = reconciled.valid;
  return { updated: true, removed: reconciled.removed };
}

/** Carga los ramos en curso como aprobaciones hipotéticas, conservando el borrador. */
export function assumeTakingCourses(state: PlannerState, rules: Requirements, options: RouteOptions) {
  const before = options.assumedPassed ?? [];
  const taking = Object.keys(state.progress).filter((code) => state.progress[code] === 'taking');
  const reconciled = assumedRouteState(state, rules, { ...options, assumedPassed: [...new Set([...before, ...taking])] });
  options.assumedPassed = reconciled.valid;
  options.assumedFailed = (options.assumedFailed ?? []).filter((code) => !reconciled.valid.includes(code));
  return { added: reconciled.valid.filter((code) => !before.includes(code)), removed: reconciled.removed };
}

/** Créditos introducidos para la simulación; nunca sobrescribe el catálogo. */
export function routeCatalog(catalog: Course[], options: RouteOptions): Course[] {
  return catalog.map((course) => {
    const value = options.creditOverrides?.[course.code];
    return course.credits === null && Number.isInteger(value) && value! > 0 && value! <= 30 ? { ...course, credits: value! } : course;
  });
}

export function offeredIn(code: string, blocks: SemesterCatalog[], term: 1 | 2): boolean {
  const semester = blocks.find((block) => block.courses.some((course) => course.code === code))?.semester;
  return semester !== undefined && (semester % 2 === 1 ? 1 : 2) === term;
}

export function canTake(code: string, state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], term: 1 | 2): boolean {
  return canSelect(code, state, rules) && offeredIn(code, blocks, term);
}

export function belongsToMention(code: string, state: Pick<PlannerState, 'mention'>, rules: Requirements): boolean {
  const rule = rules[code];
  return !rule?.mention || rule.mention === state.mention;
}

/** Aprobaciones hipotéticas solo para comparar impacto; nunca modifica el expediente. */
export function rankCourses(state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], year: number, term: 1 | 2): Recommendation[] {
  const catalog = blocks.flatMap((block) => block.courses);
  const remaining = catalog.filter(({ code }) => state.progress[code] !== 'approved' && belongsToMention(code, state, rules));
  const dependents = (code: string) => remaining.filter(({ code: dependent }) => {
    const rule = rules[dependent];
    return rule && [...rule.allOf, ...(rule.anyOf ?? []), ...(state.mention ? rule.byMention?.[state.mention] ?? [] : [])].includes(code);
  }).map(({ code }) => code);
  const memo = new Map<string, { codes: Set<string>; depth: number }>();
  const reach = (code: string, visited = new Set<string>()): { codes: Set<string>; depth: number } => {
    if (visited.has(code)) return { codes: new Set(), depth: 0 };
    const cached = memo.get(code);
    if (cached) return cached;
    const nextVisited = new Set([...visited, code]);
    const codes = new Set<string>();
    let depth = 0;
    for (const dependent of dependents(code)) {
      if (nextVisited.has(dependent)) continue;
      codes.add(dependent);
      const child = reach(dependent, nextVisited);
      child.codes.forEach((item) => codes.add(item));
      depth = Math.max(depth, 1 + child.depth);
    }
    const result = { codes, depth };
    memo.set(code, result);
    return result;
  };
  const semesterOf = (code: string) => blocks.find((block) => block.courses.some((course) => course.code === code))!.semester;
  return remaining.filter(({ code }) => canTake(code, state, rules, blocks, term)).map(({ code }) => {
    const simulated = { ...state.progress, [code]: 'approved' as const };
    const immediate = remaining.filter(({ code: target }) => target !== code && eligibility(target, state.progress, rules, state.mention) !== 'available' && eligibility(target, simulated, rules, state.mention) === 'available').map(({ code: target }) => target);
    const graph = reach(code);
    return { code, immediate, downstream: graph.codes.size, chain: graph.depth, overdue: semesterOf(code) < (year - 1) * 2 + term };
  }).sort((a, b) => b.immediate.length - a.immediate.length || b.chain - a.chain || b.downstream - a.downstream || Number(b.overdue) - Number(a.overdue) || semesterOf(a.code) - semesterOf(b.code) || a.code.localeCompare(b.code));
}

export function selectionFits(codes: string[], catalog: Course[], maxCredits: number): boolean {
  return creditTotal(codes, catalog).total <= maxCredits;
}

export function toggleCourse(code: string, state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], options: RouteOptions): 'added' | 'removed' | 'unavailable' | 'capacity' {
  if (state.selected.includes(code)) {
    state.selected = state.selected.filter((item) => item !== code);
    return 'removed';
  }
  if (!canTake(code, state, rules, blocks, options.startTerm)) return 'unavailable';
  const catalog = routeCatalog(blocks.flatMap((block) => block.courses), options);
  if (!selectionFits([...state.selected, code], catalog, options.maxCredits)) return 'capacity';
  state.selected.push(code);
  return 'added';
}

/** Selección compartida para el primer período y las elecciones futuras. */
export function toggleRouteCourse(code: string, state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], options: RouteOptions, explore = false): 'added' | 'removed' | 'unavailable' | 'capacity' {
  const baseline = assumedRouteState(state, rules, options).state;
  if (options.futureSelected?.includes(code)) {
    options.futureSelected = options.futureSelected.filter((item) => item !== code);
    return 'removed';
  }
  if (state.selected.includes(code)) { const result = toggleCourse(code, baseline, rules, blocks, options); state.selected = baseline.selected; return result; }
  if (!futureAvailable(code, state, rules, options)) return 'unavailable';
  const course = routeCatalog(blocks.flatMap((block) => block.courses), options).find((item) => item.code === code);
  if (!course) return 'unavailable';
  if ((course.credits ?? 0) > options.maxCredits) return 'capacity';
  if (canTake(code, baseline, rules, blocks, options.startTerm)) {
    const result = toggleCourse(code, baseline, rules, blocks, options);
    state.selected = baseline.selected;
    if (result !== 'capacity' || !explore) return result;
  }
  options.futureSelected = [...(options.futureSelected ?? []), code];
  return 'added';
}

/** Capacidad del semestre desde el expediente y los pasados simulados, sin aprobar lo seleccionado para cursar. */
export function semesterCapacity(state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], options: RouteOptions) {
  state = assumedRouteState(state, rules, options).state;
  const catalog = routeCatalog(blocks.flatMap((block) => block.courses), options);
  const available = catalog.filter(({ code }) => canTake(code, state, rules, blocks, options.startTerm));
  const selected = new Set(state.selected);
  const selectedTotal = creditTotal(state.selected, catalog);
  const knownTotal = available.reduce((total, course) => total + (course.credits ?? 0), 0);
  const unknown = available.filter(({ credits }) => credits === null).length;
  let remaining = Math.max(0, options.maxCredits - selectedTotal.total);
  let additional = 0;
  const pending = available.filter(({ code }) => !selected.has(code));
  for (const credits of pending.map(({ credits }) => credits).filter((credits): credits is number => credits !== null).sort((a, b) => a - b)) {
    if (credits > remaining) break;
    remaining -= credits;
    additional++;
  }
  return { available: available.length, selected: state.selected.length, pending: pending.length, additional, knownTotal, selectedTotal: selectedTotal.total, unknown, partial: selectedTotal.partial, allFit: knownTotal > options.maxCredits ? false : unknown ? null : true };
}

/** Cierre de requisitos en una copia: valida la cadena elegida sin aprobar el expediente. */
export function simulatedRouteState(state: PlannerState, rules: Requirements, options: RouteOptions) {
  state = assumedRouteState(state, rules, options).state;
  const simulated: PlannerState = { ...state, progress: { ...state.progress }, selected: [] };
  for (const code of state.selected) if (canSelect(code, state, rules)) simulated.progress[code] = 'approved';
  const valid = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const code of options.futureSelected ?? []) {
      if (valid.has(code) || state.selected.includes(code)) continue;
      if (canSelect(code, simulated, rules)) {
        simulated.progress[code] = 'approved'; valid.add(code); changed = true;
      }
    }
  }
  return { state: simulated, valid: [...valid], removed: (options.futureSelected ?? []).filter((code) => !valid.has(code)) };
}

export function futureAvailable(code: string, state: PlannerState, rules: Requirements, options: RouteOptions): boolean {
  const simulated = simulatedRouteState(state, rules, options).state;
  // Una selección futura ya marcada se mantiene interactiva para poder quitarla.
  if (options.futureSelected?.includes(code)) return simulatedRouteState(state, rules, options).valid.includes(code);
  return canSelect(code, simulated, rules);
}

export function previewUnlocks(state: PlannerState, rules: Requirements, catalog: Course[], options: RouteOptions): string[] {
  const simulated = simulatedRouteState(state, rules, options).state;
  const selected = new Set([...state.selected, ...(options.futureSelected ?? [])]);
  return catalog.filter(({ code }) => !selected.has(code) && canSelect(code, simulated, rules) && !canSelect(code, state, rules)).map(({ code }) => code);
}

/** Proyección heurística: asume aprobar al finalizar cada período, nunca dentro de él. */
export function projectRoute(state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], options: RouteOptions): ProjectedRoute {
  state = assumedRouteState(state, rules, options).state;
  const catalog = routeCatalog(blocks.flatMap((block) => block.courses), options);
  const byCode = new Map(catalog.map((course) => [course.code, course]));
  const simulated = { ...state, progress: { ...state.progress }, selected: [] };
  const periods: RoutePeriod[] = [];
  let year = options.startYear;
  let term = options.startTerm;
  let emptyPeriods = 0;
  const remaining = () => catalog.filter(({ code }) => simulated.progress[code] !== 'approved' && belongsToMention(code, simulated, rules)).map(({ code }) => code);
  for (let index = 0; index < 40 && remaining().length; index++) {
    const candidates = rankCourses(simulated, rules, blocks, year, term);
    const codes: string[] = [];
    let credits = 0;
    if (index === 0) {
      for (const code of state.selected) {
        const course = byCode.get(code);
        if (course && course.credits !== null && canTake(code, simulated, rules, blocks, term) && !codes.includes(code) && credits + course.credits <= options.maxCredits) {
          codes.push(code); credits += course.credits;
        }
      }
    } else {
      const pinned = new Set(options.futureSelected ?? []);
      const prioritized = [...candidates].sort((a, b) => Number(pinned.has(b.code)) - Number(pinned.has(a.code)));
      for (const candidate of prioritized) {
        const course = byCode.get(candidate.code)!;
        if (course.credits !== null && credits + course.credits <= options.maxCredits) {
          codes.push(course.code); credits += course.credits;
        }
      }
    }
    periods.push({ year, term, codes, credits });
    codes.forEach((code) => { simulated.progress[code] = 'approved'; });
    emptyPeriods = codes.length ? 0 : emptyPeriods + 1;
    // El primer período puede estar vacío porque la selección es del alumno.
    if (emptyPeriods >= 2 && index > 1) break;
    if (term === 1) term = 2;
    else { term = 1; year++; }
  }
  const unresolved = remaining();
  return { periods, remaining: unresolved, complete: unresolved.length === 0 };
}

/** El expediente local es la fuente de avance; v1 se lee sin escribir ni borrar su historial. */
export function loadRouteDraft(storage: StoragePort, student: StudentRecord, catalog: Course[], rules: Requirements) {
  let state = emptyState();
  let options = defaultRouteOptions(student);
  let warning: string | null = null;
  try {
    const raw = storage.getItem(ROUTE_STORAGE_KEY) ?? storage.getItem('uct.curriculum.planner.v1');
    if (raw) {
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || (data.version !== 1 && data.version !== 2)) throw new Error('Invalid draft');
      const savedAssumptions = data.options?.assumedPassed;
      options.assumedFailed = Array.isArray(data.options?.assumedFailed) ? [...new Set(data.options.assumedFailed.filter((code: unknown): code is string => typeof code === 'string' && student.progress[code] === 'taking' && catalog.some((course) => course.code === code)))] as string[] : [];
      const assumedPassed = Array.isArray(savedAssumptions) ? savedAssumptions : data.version === 2 ? [...(Array.isArray(data.selected) ? data.selected : []), ...(Array.isArray(data.options?.futureSelected) ? data.options.futureSelected : [])] : [];
      const validAssumptions = assumedRouteState({ ...emptyState(), mention: student.mention, progress: student.progress }, rules, { ...options, assumedPassed: [...new Set(assumedPassed.filter((code: unknown): code is string => typeof code === 'string' && catalog.some((course) => course.code === code)))] }).valid;
      const migrated = data.version === 2 && !Array.isArray(savedAssumptions);
      const restored = restoreState(JSON.stringify({ ...data, selected: migrated ? [] : data.selected, version: 1, mention: student.mention, progress: assumedRouteState({ ...emptyState(), mention: student.mention, progress: student.progress }, rules, { ...options, assumedPassed: validAssumptions }).state.progress }), catalog, rules);
      state = restored.state;
      warning = restored.warning;
      const savedOptions = data.options;
      if (savedOptions && Number.isInteger(savedOptions.startYear) && savedOptions.startYear >= 1 && savedOptions.startYear <= 30 && (savedOptions.startTerm === 1 || savedOptions.startTerm === 2)) {
        const creditOverrides: Record<string, number> = {};
        if (savedOptions.creditOverrides && typeof savedOptions.creditOverrides === 'object') {
          for (const course of catalog) {
            const value = savedOptions.creditOverrides[course.code];
            if (course.credits === null && Number.isInteger(value) && value > 0 && value <= 30) creditOverrides[course.code] = value;
          }
        }
        const futureSelected = Array.isArray(savedOptions.futureSelected) ? [...new Set(savedOptions.futureSelected.filter((code: unknown): code is string => typeof code === 'string' && catalog.some((course) => course.code === code)))] as string[] : [];
        options = { startYear: savedOptions.startYear, startTerm: savedOptions.startTerm, maxCredits: 30, creditOverrides, futureSelected: migrated ? [] : futureSelected, assumedPassed: validAssumptions, assumedFailed: options.assumedFailed?.filter((code) => !validAssumptions.includes(code)) };
      }
      options.assumedPassed = validAssumptions;
      if (migrated && validAssumptions.length) warning = 'Los tachados anteriores se recuperaron como ramos pasados en la simulación; la selección para cursar comienza vacía.';
    }
  } catch { warning = 'No se pudo restaurar la planificación local. El expediente simulado sigue disponible.'; }
  state.progress = { ...student.progress };
  state.mention = student.mention;
  return { state, options, warning };
}

export function persistRouteDraft(storage: StoragePort, state: PlannerState, options: RouteOptions): boolean {
  try {
    // No se persiste ni se edita el expediente académico.
    storage.setItem(ROUTE_STORAGE_KEY, JSON.stringify({ version: 2, selected: state.selected, period: state.period, savedPlan: state.savedPlan, options }));
    return true;
  } catch { return false; }
}
