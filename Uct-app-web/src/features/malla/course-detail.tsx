"use client";

import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdCheckCircle, MdLockOutline, MdClose } from 'react-icons/md';
import { mentionLabels, prerequisites } from '@/mocks/malla-prerequisites.mock';
import { semesters } from '@/mocks/malla.mock';
import type { Course } from '@/types/malla';
import { eligibility, unlockedBy } from './planner';
import { canAssumePassed, futureAvailable, offeredIn, simulatedRouteState } from './route-planner';
import { catalog, type useMallaPlanner } from './use-malla-planner';
import { courseStatus } from './course-card';
import { MallaDisclosure } from './malla-disclosure';

const describe = (code: string) => `${code} · ${catalog.find((course) => course.code === code)?.name ?? code}`;

export function CourseDetail({ course, planner, planning, explore, readOnly = false, onClose }: {
  course: Course;
  planner: ReturnType<typeof useMallaPlanner>;
  planning: boolean;
  explore: boolean;
  readOnly?: boolean;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(true);
  const { state, options, planningState } = planner;
  const status = courseStatus(course.code, planner, planning, !readOnly && !planning);
  const plannedPeriod = state.selected.includes(course.code)
    ? planner.planningPeriods.find((period) => period.academicYear === options.startYear && period.term === options.startTerm)
    : undefined;
  const [manualCredits, setManualCredits] = useState(options.creditOverrides?.[course.code]?.toString() ?? '');
  const rule = prerequisites[course.code];
  const selected = planning ? state.selected.includes(course.code) || Boolean(options.futureSelected?.includes(course.code)) : Boolean(options.assumedPassed?.includes(course.code));
  const actionable = selected || (planning ? futureAvailable(course.code, state, prerequisites, options) && (explore || offeredIn(course.code, semesters, options.startTerm)) : canAssumePassed(course.code, planningState, prerequisites));
  const projected = simulatedRouteState(state, prerequisites, options).state;
  const dependentCodes = unlockedBy(course.code, prerequisites).filter((code) => !prerequisites[code]?.mention || prerequisites[code]?.mention === state.mention);
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const progressLabels = { pending: 'Pendiente', approved: 'Aprobado', taking: 'Cursando', failed: 'Reprobado' };
  function requirementsList(codes: string[]) {
    return <ul className="space-y-2">{codes.map((code) => {
      const passed = planningState.progress[code] === 'approved';
      const Icon = passed ? MdCheckCircle : MdLockOutline;
      return <li key={code} className="flex items-start gap-2 text-sm"><Icon aria-hidden className="size-4 mt-0.5 shrink-0" /><span>{describe(code)}<span className="block text-xs text-uct-text-secondary">{passed ? state.progress[code] === 'approved' ? 'Ya aprobado' : 'Aprobado en simulación' : 'Aún debes aprobarlo'}</span></span></li>;
    })}</ul>;
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen} onOpenChangeComplete={(isOpen) => { if (!isOpen) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
        <Dialog.Popup className="malla-dialog malla-course-dialog fixed z-modal bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-xl bg-uct-card p-5 pb-safe text-uct-base-text shadow-xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-xl outline-none">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <Dialog.Title className="font-heading text-xl font-bold leading-snug">{course.name}</Dialog.Title>
              <Dialog.Description key={`${credits}-${status.label}`} className="malla-feedback text-sm text-uct-text-secondary mt-2">{course.code} · {credits ?? 'Por confirmar'} créditos · {status.label}</Dialog.Description>
            </div>
            <Dialog.Close aria-label="Cerrar detalle" className="size-11 shrink-0 grid place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
          </div>
          <div className="space-y-5 pb-5">
            {plannedPeriod && <p className="rounded-xl bg-uct-malla-curso-bg p-3 text-sm font-semibold text-uct-malla-curso-text">Planificado para {plannedPeriod.term === 1 ? 'primer' : 'segundo'} semestre {plannedPeriod.year}</p>}
            {!planning && <p className="text-sm text-uct-text-secondary">Estado registrado: {progressLabels[state.progress[course.code] ?? 'pending']}</p>}
            <section className="space-y-3">
              <h3 className="font-heading font-bold text-base">Para tomar este ramo</h3>
              {rule == null ? <p className="text-sm">Aún no sabemos qué ramos necesitas aprobar para tomarlo.</p> : <>
                {rule.mention && <p className="text-sm">Pertenece a la mención {mentionLabels[rule.mention]}.{rule.mention !== state.mention ? ' Tu mención registrada es diferente.' : ''}</p>}
                {rule.throughSemester ? <>
                  <p className="text-sm leading-relaxed">Debes aprobar todos los ramos hasta el semestre {rule.throughSemester}, inclusive{rule.byMention ? ', incluidos los de tu mención' : ''}.</p>
                  {rule.byMention && !state.mention && <p className="text-sm text-uct-text-secondary">Falta tu mención para mostrar los ramos que necesitas aprobar.</p>}
                  <MallaDisclosure title="Ver qué ramos debes aprobar">
                    {requirementsList([...rule.allOf, ...(rule.byMention && state.mention ? rule.byMention[state.mention] : [])])}
                  </MallaDisclosure>
                </> : rule.allOf.length > 0 && <><p className="text-sm text-uct-text-secondary">Debes aprobar todos estos ramos:</p>{requirementsList(rule.allOf)}</>}
                {Boolean(rule.anyOf?.length) && <><p className="text-sm text-uct-text-secondary">Debes aprobar al menos uno:</p>{requirementsList(rule.anyOf!)}</>}
                {!rule.throughSemester && rule.byMention && (state.mention ? <><p className="text-sm text-uct-text-secondary">También los ramos de tu mención:</p>{requirementsList(rule.byMention[state.mention])}</> : <p className="text-sm">Falta tu mención para mostrar los ramos que necesitas aprobar.</p>)}
                {!rule.allOf.length && !rule.anyOf?.length && !rule.byMention && <p className="text-sm">Puedes tomarlo sin aprobar otros ramos antes.</p>}
              </>}
            </section>
            <section className="space-y-3">
              <h3 className="font-heading font-bold text-base">Ramos que necesitan esta asignatura</h3>
              {dependentCodes.length ? <ul className="space-y-2 text-sm">{dependentCodes.map((code) => <li key={code}>{describe(code)}<span className="block text-xs text-uct-text-secondary">{eligibility(code, projected.progress, prerequisites, state.mention) === 'available' ? 'Ya puedes tomarlo en la simulación' : 'Aún debes aprobar otros ramos'}</span></li>)}</ul> : <p className="text-sm text-uct-text-secondary">No hay otros ramos que exijan aprobar esta asignatura.</p>}
            </section>
            {!readOnly && course.credits === null && <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); planner.setCredits(course.code, manualCredits); }}>
              <label htmlFor="manual-credits" className="block text-sm font-semibold">Créditos para la simulación</label>
              <p className="text-xs text-uct-text-secondary">Por confirmar en el catálogo. Revisa el valor antes de proyectar su aprobación.</p>
              <div className="flex gap-2">
                <input id="manual-credits" type="number" min={1} max={30} step={1} value={manualCredits} onChange={(event) => setManualCredits(event.target.value)} className="min-w-0 w-full h-11 px-3 rounded-xl border border-uct-border bg-uct-bg focus-visible:outline-2 focus-visible:outline-uct-primary" />
                <button type="submit" className="min-h-11 px-4 rounded-xl bg-uct-primary-light text-uct-base-text font-semibold text-sm focus-visible:outline-2 focus-visible:outline-uct-primary">Aplicar</button>
              </div>
            </form>}
            {!readOnly && <><p className="text-sm text-uct-text-secondary">{planning ? `La planificación considera un máximo de 30 créditos y la oferta de semestres ${options.startTerm === 1 ? 'impares' : 'pares'}. Seleccionar no equivale a aprobar ni inscribir.` : 'Simula el resultado para ver qué ramos podrías tomar después. Tu avance registrado no cambia.'}</p>
            <button type="button" disabled={!actionable} onClick={() => { if (planning) planner.toggleSelected(course.code, explore); else planner.togglePassed(course.code); }} className="w-full min-h-11 rounded-xl px-4 py-3 bg-uct-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">
              {planning ? selected ? 'Quitar de la planificación' : 'Agregar a la planificación' : selected ? state.progress[course.code] === 'taking' ? 'Reprobar en simulación' : 'Deshacer aprobación simulada' : 'Aprobar en simulación'}
            </button>
            <div role="status" aria-live="polite">{planner.feedback && <p key={planner.feedback} className="malla-feedback text-sm leading-relaxed text-uct-text-secondary">{planner.feedback}</p>}</div></>}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
