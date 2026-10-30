"use client";

import { useEffect, useState } from 'react';
import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { demoAcademicPeriod, demoStudent } from '@/mocks/malla-student.mock';
import { creditTotal, emptyState, type PlannerState } from './planner';
import {
  assumedRouteState, assumeTakingCourses, canTake, defaultRouteOptions, loadRouteDraft,
  nextPlanningPeriods, persistRouteDraft, projectRoute, rankCourses, routeCatalog, selectionFits,
  simulatedRouteState, toggleAssumedPassed, toggleRouteCourse, type RouteOptions,
} from './route-planner';

export const catalog = semesters.flatMap(({ courses }) => courses);
type Draft = { state: PlannerState; options: RouteOptions };
const planningPeriods = nextPlanningPeriods(demoAcademicPeriod.year, demoAcademicPeriod.term).map((period) => ({
  ...period, academicYear: demoStudent.academicYear + period.year - demoAcademicPeriod.year,
}));

function reconcileDraft(draft: Draft) {
  const { state, options } = draft;
  const assumptions = assumedRouteState(state, prerequisites, options);
  options.assumedPassed = assumptions.valid;
  const removed = state.selected.filter((code) => !canTake(code, assumptions.state, prerequisites, semesters, options.startTerm));
  state.selected = state.selected.filter((code) => !removed.includes(code));
  if (!selectionFits(state.selected, routeCatalog(catalog, options), options.maxCredits)) {
    removed.push(...state.selected);
    state.selected = [];
  }
  const future = simulatedRouteState(state, prerequisites, options);
  options.futureSelected = future.valid;
  return [...assumptions.removed, ...removed, ...future.removed];
}

export function useMallaPlanner() {
  const [draft, setDraft] = useState<Draft>(() => ({
    state: { ...emptyState(), mention: demoStudent.mention, progress: { ...demoStudent.progress } },
    options: { ...defaultRouteOptions(demoStudent), startYear: planningPeriods[0].academicYear, startTerm: planningPeriods[0].term },
  }));
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      let restored: Draft & { warning?: string | null };
      try { restored = loadRouteDraft(window.localStorage, demoStudent, catalog, prerequisites); }
      catch {
        restored = {
          state: { ...emptyState(), mention: demoStudent.mention, progress: { ...demoStudent.progress } },
          options: defaultRouteOptions(demoStudent),
          warning: 'El navegador no permite almacenamiento local. Puedes planificar durante esta sesión.',
        };
      }
      // Las aprobaciones simuladas se comparten con Mi malla; no hay ruta futura editable.
      restored.options.futureSelected = [];
      const period = planningPeriods.find((item) => item.academicYear === restored.options.startYear && item.term === restored.options.startTerm)
        ?? (restored.state.selected.length ? planningPeriods.find((item) => item.term === restored.options.startTerm) : undefined)
        ?? planningPeriods[0];
      restored.options.startYear = period.academicYear;
      restored.options.startTerm = period.term;
      const removed = reconcileDraft(restored);
      setDraft({ state: restored.state, options: restored.options });
      setFeedback(removed.length ? `Se retiraron del borrador ramos sin requisitos u oferta válida: ${removed.join(', ')}.` : restored.warning ?? '');
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  const { state, options } = draft;
  const planningState = assumedRouteState(state, prerequisites, options).state;
  const effectiveCatalog = routeCatalog(catalog, options);
  const recommendations = rankCourses(planningState, prerequisites, semesters, options.startYear, options.startTerm);
  const route = projectRoute(state, prerequisites, semesters, options);
  const total = creditTotal(state.selected, effectiveCatalog);

  function copy(): Draft {
    return { state: { ...state, progress: { ...state.progress }, selected: [...state.selected] }, options: { ...options, assumedPassed: [...(options.assumedPassed ?? [])], assumedFailed: [...(options.assumedFailed ?? [])], futureSelected: [...(options.futureSelected ?? [])], creditOverrides: { ...options.creditOverrides } } };
  }

  function commit(next: Draft, message: string, saving = false) {
    const removed = reconcileDraft(next);
    let stored = false;
    try { stored = persistRouteDraft(window.localStorage, next.state, next.options); } catch { /* El acceso a localStorage también puede fallar. */ }
    if (saving && !stored) next.state.savedPlan = state.savedPlan;
    setDraft(next);
    setFeedback(stored ? `${message}${removed.length ? ` Se retiraron ramos sin requisitos u oferta para este semestre: ${removed.join(', ')}.` : ''}` : 'No se pudo guardar en este navegador. Los cambios se conservan solo durante esta sesión.');
    return stored;
  }

  function togglePassed(code: string) {
    const next = copy();
    const wasPassed = next.options.assumedPassed?.includes(code);
    const result = toggleAssumedPassed(code, next.state, prerequisites, next.options);
    if (!result.updated) { setFeedback('Este ramo no se puede considerar pasado: revisa sus requisitos y mención en el detalle.'); return; }
    commit(next, `${wasPassed ? state.progress[code] === 'taking' ? 'Reprobado en simulación.' : 'Aprobación simulada deshecha.' : 'Aprobado en simulación.'}${result.removed.length ? ` Se retiraron también: ${result.removed.join(', ')}.` : ''}`);
  }

  function toggleSelected(code: string, explore = false) {
    const next = copy();
    const result = toggleRouteCourse(code, next.state, prerequisites, semesters, next.options, explore);
    if (result === 'unavailable') { setFeedback('Este ramo no está habilitado. Consulta sus requisitos, mención y oferta en el detalle.'); return; }
    if (result === 'capacity') { setFeedback('No se agregó el ramo: superaría los 30 créditos del semestre. Quita otro de tu selección.'); return; }
    commit(next, result === 'added' ? 'Ramo agregado.' : 'Ramo quitado.');
  }

  function planCurrentSemester() {
    const next = copy();
    const { added, removed } = assumeTakingCourses(next.state, prerequisites, next.options);
    commit(next, `${added.length ? `Se cargaron ${added.length} ramos en curso como aprobados en la simulación.` : removed.length ? 'Hay ramos en curso que no se pudieron cargar en la simulación.' : 'Los ramos en curso habilitados ya están considerados en la simulación.'}${removed.length ? ` Revisa los requisitos de: ${removed.join(', ')}.` : ''} Tu expediente no cambia.`);
  }

  function changePeriod(startYear: number, startTerm: 1 | 2) {
    if (!Number.isInteger(startYear) || startYear < 1 || startYear > 30) { setFeedback('Ingresa un año de carrera entre 1 y 30.'); return; }
    const next = copy();
    next.options.startYear = startYear;
    next.options.startTerm = startTerm;
    commit(next, 'Semestre actualizado.');
  }

  function suggest() {
    const next = copy();
    const added: string[] = [];
    for (const { code } of recommendations) {
      if (!next.state.selected.includes(code) && !next.options.futureSelected?.includes(code) && effectiveCatalog.find((course) => course.code === code)?.credits !== null && selectionFits([...next.state.selected, code], effectiveCatalog, options.maxCredits)) {
        next.state.selected.push(code);
        added.push(code);
      }
    }
    commit(next, added.length ? `Se agregaron ${added.length} ramos sugeridos. Revisa tu selección antes de guardar.` : 'No caben más ramos con créditos conocidos en este semestre.');
  }

  function setCredits(code: string, raw: string) {
    const value = Number(raw);
    if (catalog.find((course) => course.code === code)?.credits !== null) return false;
    if (raw.trim() && (!Number.isInteger(value) || value < 1 || value > 30)) { setFeedback('Ingresa créditos enteros entre 1 y 30, o deja el campo vacío.'); return false; }
    const next = copy();
    if (raw.trim()) next.options.creditOverrides![code] = value;
    else delete next.options.creditOverrides![code];
    if (!selectionFits(state.selected, routeCatalog(catalog, next.options), options.maxCredits)) { setFeedback('Estos créditos superarían el límite de 30. Quita un ramo antes de aplicarlos.'); return false; }
    commit(next, 'Créditos de simulación actualizados. El catálogo no cambia.');
    return true;
  }

  function savePlan(period: string) {
    const next = copy();
    const removed = reconcileDraft(next);
    if (removed.length || !next.state.selected.length && !next.options.futureSelected?.length) { setFeedback('Agrega al menos un ramo habilitado y revisa tu selección antes de guardar.'); return; }
    next.state.period = period.trim().slice(0, 80) || 'Próximo período';
    next.state.savedPlan = { period: next.state.period, selected: [...next.state.selected], futureSelected: [...(next.options.futureSelected ?? [])], assumedPassed: [...(next.options.assumedPassed ?? [])], assumedFailed: [...(next.options.assumedFailed ?? [])], savedAt: new Date().toISOString() };
    const savedTotal = creditTotal([...next.state.selected, ...(next.options.futureSelected ?? [])], routeCatalog(catalog, next.options));
    commit(next, `Planificación guardada.${savedTotal.partial ? ' Hay créditos por confirmar.' : ''}`, true);
  }

  return { state, options, planningPeriods, planningState, effectiveCatalog, recommendations, route, total, ready, feedback, togglePassed, toggleSelected, planCurrentSemester, changePeriod, suggest, setCredits, savePlan };
}
