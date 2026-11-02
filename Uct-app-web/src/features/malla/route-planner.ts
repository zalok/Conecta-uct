import { canApprove, canSelect, creditTotal, eligibility, emptyState, restoreState } from './planner';
import type { PlannerState, StoragePort } from './planner';
import type { Course } from '@/types/malla';
import type { Requirements } from '@/types/malla';
import type { StudentRecord } from '@/types/malla';

export interface SemesterCatalog { semester: number; courses: Course[]; }
export interface PeriodEdit { added: string[]; excluded: string[]; }
export interface RouteOptions { startYear: number; startTerm: 1 | 2; maxCredits: number; horizon?: 1 | 2; creditOverrides?: Record<string, number>; futureSelected?: string[]; assumedPassed?: string[]; assumedFailed?: string[]; autoPlan?: boolean; periodEdits?: Record<string, PeriodEdit>; manualSelection?: boolean; }
export interface Recommendation {
  code: string;
  immediate: string[];
  downstream: number;
  chain: number;
  overdue: boolean;
}
export interface RoutePeriod { year: number; term: 1 | 2; codes: string[]; credits: number; candidates?: Recommendation[]; progress?: PlannerState['progress']; }
export interface ProjectedRoute { periods: RoutePeriod[]; remaining: string[]; complete: boolean; removedEdits?: string[]; }
export const periodKey = (year: number, term: 1 | 2) => `${year}-${term}`;
export const ROUTE_STORAGE_KEY = 'uct.curriculum.route.v2';
export const defaultRouteOptions = (student: StudentRecord): RouteOptions => ({ startYear: student.academicYear, startTerm: 1, maxCredits: 30, assumedPassed: [] });

/** Los ajustes lejanos se conservan, pero no reservan ramos de la propuesta cercana. */
export function planningOptions(options: RouteOptions, horizon = options.horizon ?? 1): RouteOptions {
  const start = options.startYear * 2 + options.startTerm;
  return { ...options, periodEdits: Object.fromEntries(Object.entries(options.periodEdits ?? {}).filter(([key]) => {
    const [year, term] = key.split('-').map(Number);
    return year * 2 + term >= start && year * 2 + term < start + horizon;
  })) };
}

export function planningSignature(route: ProjectedRoute, options: RouteOptions) {
  const horizon = options.horizon ?? 1;
  return JSON.stringify({ horizon, route: routeSignature({ ...route, periods: route.periods.slice(0, horizon), remaining: [] }, planningOptions(options)) });
}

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
  const removedEdits: string[] = [];
  const reserved = new Map<string, string>();
  if (options.autoPlan) for (const [key, edit] of Object.entries(options.periodEdits ?? {})) {
    for (const code of edit.added) if (!reserved.has(code)) reserved.set(code, key);
  }
  let year = options.startYear;
  let term = options.startTerm;
  let emptyPeriods = 0;
  const remaining = () => catalog.filter(({ code }) => simulated.progress[code] !== 'approved' && belongsToMention(code, simulated, rules)).map(({ code }) => code);
  for (let index = 0; index < 40 && remaining().length; index++) {
    const candidates = rankCourses(simulated, rules, blocks, year, term);
    const codes: string[] = [];
    let credits = 0;
    const key = periodKey(year, term);
    const edit = options.autoPlan ? options.periodEdits?.[key] : undefined;
    const progress = options.autoPlan ? { ...simulated.progress } : undefined;
    if (options.autoPlan) {
      for (const code of edit?.added ?? []) {
        const course = byCode.get(code);
        if (course && course.credits !== null && canTake(code, simulated, rules, blocks, term) && !codes.includes(code) && credits + course.credits <= options.maxCredits) {
          codes.push(code); credits += course.credits;
        } else removedEdits.push(`${key}:${code}`);
        reserved.delete(code);
      }
      for (const candidate of candidates) {
        const course = byCode.get(candidate.code)!;
        if (!codes.includes(course.code) && !edit?.excluded.includes(course.code) && !reserved.has(course.code) && course.credits !== null && credits + course.credits <= options.maxCredits) {
          codes.push(course.code); credits += course.credits;
        }
      }
    } else if (index === 0) {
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
    periods.push({ year, term, codes, credits, ...(options.autoPlan ? { candidates, progress } : {}) });
    codes.forEach((code) => { simulated.progress[code] = 'approved'; });
    emptyPeriods = codes.length ? 0 : emptyPeriods + 1;
    // El primer período puede estar vacío porque la selección es del alumno.
    const futureEdit = Object.keys(options.periodEdits ?? {}).some((item) => {
      const [editYear, editTerm] = item.split('-').map(Number);
      return editYear * 2 + editTerm > year * 2 + term;
    });
    if (emptyPeriods >= 2 && index > 1 && (!options.autoPlan || !futureEdit)) break;
    if (term === 1) term = 2;
    else { term = 1; year++; }
  }
  const unresolved = remaining();
  return { periods, remaining: unresolved, complete: unresolved.length === 0, ...(options.autoPlan ? { removedEdits } : {}) };
}

export function togglePeriodSelection(code: string, year: number, term: 1 | 2, state: PlannerState, rules: Requirements, blocks: SemesterCatalog[], options: RouteOptions): 'added' | 'removed' | 'unavailable' | 'capacity' {
  const period = projectRoute(state, rules, blocks, options).periods.find((item) => item.year === year && item.term === term);
  if (!period) return 'unavailable';
  const removing = period.codes.includes(code);
  const course = routeCatalog(blocks.flatMap((block) => block.courses), options).find((item) => item.code === code);
  if (!removing && (!period.candidates?.some((item) => item.code === code) || !course || course.credits === null)) return 'unavailable';
  if (!removing && period.credits + course!.credits! > options.maxCredits) return 'capacity';
  options.periodEdits ??= {};
  const key = periodKey(year, term);
  const edit = options.periodEdits[key] ?? { added: [], excluded: [] };
  if (removing) {
    edit.added = edit.added.filter((item) => item !== code);
    edit.excluded = [...new Set([...edit.excluded, code])];
  } else {
    for (const other of Object.values(options.periodEdits)) other.added = other.added.filter((item) => item !== code);
    edit.added = [...edit.added, code];
    edit.excluded = edit.excluded.filter((item) => item !== code);
  }
  options.periodEdits[key] = edit;
  return removing ? 'removed' : 'added';
}

/** Firma de la propuesta y sus supuestos, independiente de la fecha de guardado. */
export function routeSignature(route: ProjectedRoute, options: RouteOptions) {
  return JSON.stringify({
    periods: route.periods.map(({ year, term, codes, credits }) => ({ year, term, codes, credits })),
    remaining: route.remaining,
    passed: [...(options.assumedPassed ?? [])].sort(), failed: [...(options.assumedFailed ?? [])].sort(),
    edits: Object.entries(options.periodEdits ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([key, edit]) => [key, [...edit.added].sort(), [...edit.excluded].sort()]),
    credits: Object.entries(options.creditOverrides ?? {}).sort(([a], [b]) => a.localeCompare(b)),
  });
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
      const restored = restoreState(JSON.stringify({ ...data, selected: migrated ? [] : data.selected, version: 1, mention: student.mention, progress: assumedRouteState({ ...emptyState(), mention: student.mention, progress: student.progress }, rules, { ...options, assumedPassed: validAssumptions }).state.progress }), catalog, rules, data.options?.manualSelection === true);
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
      options.horizon = data.options?.horizon === 2 ? 2 : 1;
      options.manualSelection = data.options?.manualSelection === true;
      if (data.options?.periodEdits && typeof data.options.periodEdits === 'object' && !Array.isArray(data.options.periodEdits)) {
        options.periodEdits = {};
        const knownCodes = new Set(catalog.map(({ code }) => code));
        const codes = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((code): code is string => typeof code === 'string' && knownCodes.has(code)))] : [];
        for (const [key, value] of Object.entries(data.options.periodEdits)) {
          if (!/^([1-9]|[12]\d|30)-[12]$/.test(key) || !value || typeof value !== 'object') continue;
          const edit = value as Record<string, unknown>;
          const added = codes(edit.added);
          options.periodEdits[key] = { added, excluded: codes(edit.excluded).filter((code) => !added.includes(code)) };
        }
      }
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
