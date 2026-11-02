import type { Course } from '@/types/malla';
import type { Mention, Requirements, Progress } from '@/types/malla';

export type { Progress } from '@/types/malla';
export type Eligibility = 'unknown' | 'blocked' | 'available';
export interface SavedRoutePeriod { year: number; term: 1 | 2; codes: string[]; credits: number; }
export interface SavedPlan { period: string; selected: string[]; savedAt: string; horizon?: 1 | 2; futureSelected?: string[]; assumedPassed?: string[]; assumedFailed?: string[]; route?: SavedRoutePeriod[]; signature?: string; }
export interface PlannerState {
  version: 1;
  mention: Mention | null;
  progress: Record<string, Progress>;
  selected: string[];
  period: string;
  savedPlan: SavedPlan | null;
}
export const STORAGE_KEY = 'uct.curriculum.planner.v1';
export const emptyState = (): PlannerState => ({ version: 1, mention: null, progress: {}, selected: [], period: 'Próximo período', savedPlan: null });

export function eligibility(code: string, progress: PlannerState['progress'], requirements: Requirements, mention: Mention | null = null): Eligibility {
  const rule = requirements[code];
  if (rule == null) return 'unknown';
  if ((rule.mention || rule.byMention) && !mention) return 'unknown';
  if (rule.mention && rule.mention !== mention) return 'blocked';
  const approved = (prerequisite: string) => progress[prerequisite] === 'approved';
  const allMet = rule.allOf.every(approved);
  const anyMet = !rule.anyOf?.length || rule.anyOf.some(approved);
  const mentionMet = !rule.byMention || (mention !== null && rule.byMention[mention].every(approved));
  return allMet && anyMet && mentionMet ? 'available' : 'blocked';
}

export function canSelect(code: string, state: PlannerState, requirements: Requirements): boolean {
  const progress = state.progress[code] ?? 'pending';
  return (progress === 'pending' || progress === 'failed') && eligibility(code, state.progress, requirements, state.mention) === 'available';
}

/** Mantiene las aprobaciones históricas; todo nuevo aprobado exige requisitos cumplidos. */
export function canApprove(code: string, state: PlannerState, requirements: Requirements): boolean {
  return state.progress[code] === 'approved' || eligibility(code, state.progress, requirements, state.mention) === 'available';
}

export type ApprovalBlockReason = 'missing-mention' | 'other-mention' | 'unknown-requirements' | 'unmet-prerequisites';
export type ProgressChange = { updated: false; reason: ApprovalBlockReason } | { updated: true; removed: string[] };

/** Rechaza aprobaciones bloqueadas antes de modificar el avance o la selección. */
export function changeProgress(code: string, progress: Progress, state: PlannerState, requirements: Requirements): ProgressChange {
  if (progress === 'approved' && !canApprove(code, state, requirements)) {
    const rule = requirements[code];
    const reason: ApprovalBlockReason = rule == null ? 'unknown-requirements'
      : (rule.mention || rule.byMention) && !state.mention ? 'missing-mention'
      : rule.mention && rule.mention !== state.mention ? 'other-mention'
      : 'unmet-prerequisites';
    return { updated: false, reason };
  }
  state.progress[code] = progress;
  return { updated: true, removed: reconcile(state, requirements) };
}

export function unlockedBy(code: string, requirements: Requirements): string[] {
  return Object.entries(requirements).filter(([, rule]) => rule && [...rule.allOf, ...(rule.anyOf ?? []), ...Object.values(rule.byMention ?? {}).flat()].includes(code)).map(([dependent]) => dependent);
}

export function reconcile(state: PlannerState, requirements: Requirements): string[] {
  const removed = state.selected.filter((code) => !canSelect(code, state, requirements));
  state.selected = state.selected.filter((code) => canSelect(code, state, requirements));
  return removed;
}

export function creditTotal(selected: string[], catalog: Course[]) {
  const chosen = catalog.filter(({ code }) => selected.includes(code));
  return { total: chosen.reduce((sum, course) => sum + (course.credits ?? 0), 0), partial: chosen.some(({ credits }) => credits === null) };
}

/** Valida el almacenamiento y descarta referencias que no pertenecen al catálogo. */
export function restoreState(raw: string | null, catalog: Course[], requirements: Requirements, preserveSavedPeriods = false): { state: PlannerState; warning: string | null } {
  const state = emptyState();
  if (raw === null) return { state, warning: null };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') throw new Error();
    const data = value as Record<string, unknown>;
    if (data.version !== 1 || !data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress) || !Array.isArray(data.selected) || typeof data.period !== 'string') throw new Error();
    const codes = new Set(catalog.map(({ code }) => code));
    const sanitize = (selected: unknown[]): string[] => [...new Set(selected.filter((code): code is string => typeof code === 'string' && codes.has(code)))];
    let corrected = false;
    if (data.mention === 'information' || data.mention === 'software') state.mention = data.mention;
    else if (data.mention !== undefined && data.mention !== null) corrected = true;
    for (const [code, progress] of Object.entries(data.progress)) {
      if (codes.has(code) && (progress === 'pending' || progress === 'taking' || progress === 'approved' || progress === 'failed')) state.progress[code] = progress;
      else corrected = true;
    }
    state.selected = sanitize(data.selected);
    corrected ||= state.selected.length !== data.selected.length;
    state.period = data.period.slice(0, 80).trim() || 'Próximo período';
    if (data.savedPlan && typeof data.savedPlan === 'object') {
      const saved = data.savedPlan as Record<string, unknown>;
      if (typeof saved.period === 'string' && Array.isArray(saved.selected) && typeof saved.savedAt === 'string' && Number.isFinite(Date.parse(saved.savedAt))) {
        state.savedPlan = { period: saved.period.slice(0, 80), selected: sanitize(saved.selected), savedAt: saved.savedAt };
        if (saved.horizon === 1 || saved.horizon === 2) state.savedPlan.horizon = saved.horizon;
        if (Array.isArray(saved.futureSelected)) state.savedPlan.futureSelected = sanitize(saved.futureSelected);
        if (Array.isArray(saved.assumedPassed)) state.savedPlan.assumedPassed = sanitize(saved.assumedPassed);
        if (Array.isArray(saved.assumedFailed)) state.savedPlan.assumedFailed = sanitize(saved.assumedFailed);
        if (Array.isArray(saved.route)) {
          const seen = new Set<string>();
          state.savedPlan.route = saved.route.slice(0, 40).flatMap((item: unknown) => {
            if (!item || typeof item !== 'object') return [];
            const period = item as Record<string, unknown>;
            if (!Number.isInteger(period.year) || Number(period.year) < 1900 || Number(period.year) > 9999 || (period.term !== 1 && period.term !== 2) || !Array.isArray(period.codes)) return [];
            const selected = sanitize(period.codes).filter((code) => preserveSavedPeriods || !seen.has(code));
            selected.forEach((code) => seen.add(code));
            const credits = Number.isInteger(period.credits) && Number(period.credits) >= 0 && Number(period.credits) <= 30 ? Number(period.credits) : creditTotal(selected, catalog).total;
            return [{ year: Number(period.year), term: period.term, codes: selected, credits }];
          });
          if (typeof saved.signature === 'string' && saved.signature.length <= 100000) state.savedPlan.signature = saved.signature;
        }
      } else corrected = true;
    }
    const removed = reconcile(state, requirements);
    return { state, warning: removed.length ? `Se retiraron del borrador ${removed.join(', ')} porque ya no pueden seleccionarse.` : corrected ? 'Se descartaron datos locales incompatibles; revisa tu avance y selección.' : null };
  } catch {
    return { state, warning: 'El almacenamiento local no era válido. Se inició un borrador vacío.' };
  }
}

export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void; }
export function loadState(storage: StoragePort, catalog: Course[], requirements: Requirements) {
  try { return restoreState(storage.getItem(STORAGE_KEY), catalog, requirements); }
  catch { return { state: emptyState(), warning: 'No se pudo acceder al almacenamiento. Puedes trabajar en esta sesión.' }; }
}
export function persistState(storage: StoragePort, state: PlannerState): boolean {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
