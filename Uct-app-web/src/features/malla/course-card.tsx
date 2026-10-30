"use client";

import { useEffect, useMemo, useState, type ButtonHTMLAttributes, type Ref } from 'react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';
import { MdCheckCircle, MdSchedule, MdCancel, MdLockOutline } from 'react-icons/md';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import type { Course } from '@/types/malla';
import { cn } from '@/lib/utils';
import { eligibility } from './planner';
import { canAssumePassed, futureAvailable, offeredIn } from './route-planner';
import { semesters } from '@/mocks/malla.mock';
import { createPressGesture, HOLD_MS } from './press-gesture';
import type { useMallaPlanner } from './use-malla-planner';

type Planner = ReturnType<typeof useMallaPlanner>;
interface Props {
  course: Course;
  planner: Planner;
  planning: boolean;
  explore?: boolean;
  compact?: boolean;
  readOnly?: boolean;
  onDetail: (course: Course) => void;
  ref?: Ref<HTMLElement>;
}

export function courseStatus(code: string, planner: Planner, planning = false, editing = false) {
  const { state, options, planningState } = planner;
  if (state.progress[code] === 'approved') return { label: 'Aprobado', kind: 'passed' as const };
  if (options.assumedPassed?.includes(code)) return { label: 'Aprobado en simulación', kind: 'passed' as const };
  if (state.selected.includes(code)) return { label: 'Planificado', kind: 'planned' as const };
  if (options.assumedFailed?.includes(code) && !planning) return { label: 'Reprobado en simulación', kind: 'failed' as const };
  if (state.progress[code] === 'taking' && !options.assumedFailed?.includes(code)) return { label: 'Cursando', kind: 'planned' as const };
  if (options.futureSelected?.includes(code)) return { label: 'En ruta futura', kind: 'planned' as const };
  if (!planning && !editing && state.progress[code] === 'failed') return { label: 'Reprobado', kind: 'failed' as const };
  const rule = prerequisites[code];
  if (rule?.mention && rule.mention !== state.mention) return { label: 'Otra mención', kind: 'blocked' as const };
  const available = eligibility(code, planningState.progress, prerequisites, state.mention);
  if (available === 'unknown') return { label: 'Requisitos por confirmar', kind: 'blocked' as const };
  if (available === 'blocked') return futureAvailable(code, state, prerequisites, options)
    ? { label: 'Habilitado en ruta futura', kind: 'planned' as const }
    : { label: 'Debes aprobar otros ramos antes', kind: 'blocked' as const };
  return !planning || offeredIn(code, semesters, options.startTerm)
    ? { label: 'Disponible', kind: 'available' as const }
    : { label: 'Próxima oferta', kind: 'available' as const };
}

export function CourseCard({ course, planner, planning, explore = false, compact = false, readOnly = false, onDetail, ref }: Props) {
  const present = useIsPresent();
  const reducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const { state, options, planningState } = planner;
  const editing = !planning && !readOnly;
  const status = courseStatus(course.code, planner, planning, editing);
  const selected = planning ? state.selected.includes(course.code) || Boolean(options.futureSelected?.includes(course.code)) : Boolean(options.assumedPassed?.includes(course.code));
  const actionable = selected || (planning
    ? futureAvailable(course.code, state, prerequisites, options) && (explore || offeredIn(course.code, semesters, options.startTerm))
    : canAssumePassed(course.code, planningState, prerequisites));
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const progress = state.progress[course.code];
  const academicStatus = progress === 'approved' ? 'Aprobado' : progress === 'taking' ? 'En curso' : progress === 'failed' ? 'Reprobado' : null;
  const visibleStatus = planning || editing ? status.label : state.selected.includes(course.code) ? 'Planificado' : options.assumedPassed?.includes(course.code) ? 'Aprobado simulado' : options.assumedFailed?.includes(course.code) ? 'Reprobado simulado' : academicStatus ?? (status.kind === 'available' ? 'Disponible' : null);
  const Icon = status.kind === 'passed' ? MdCheckCircle : status.kind === 'failed' ? MdCancel : MdSchedule;
  const gesture = useMemo(() => createPressGesture(() => onDetail(course), (callback, duration) => window.setTimeout(callback, duration), (timer) => window.clearTimeout(timer), setHolding, !reducedMotion), [onDetail, course, reducedMotion]);
  const holdHandlers: ButtonHTMLAttributes<HTMLButtonElement> = {
    onPointerDown: (event) => {
      if (!event.isPrimary || event.button !== 0) { gesture.cancel(); return; }
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.start(event.clientX, event.clientY);
    },
    onPointerMove: (event) => { gesture.move(event.clientX, event.clientY); },
    onPointerUp: () => gesture.release(),
    onPointerCancel: () => gesture.cancel(),
    onLostPointerCapture: () => gesture.cancel(),
    onPointerLeave: () => gesture.cancel(),
    onBlur: () => gesture.cancel(),
    onContextMenu: (event) => event.preventDefault(),
  };

  useEffect(() => {
    const cancel = () => gesture.cancel();
    window.addEventListener('blur', cancel);
    document.addEventListener('scroll', cancel, true);
    return () => {
      gesture.cancel();
      window.removeEventListener('blur', cancel);
      document.removeEventListener('scroll', cancel, true);
    };
  }, [gesture]);

  return (
    <motion.article ref={ref} inert={!present} data-holding={holding || undefined} layout={planning && !explore && !reducedMotion ? 'position' : false} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className={cn('malla-card relative w-full min-h-0 min-w-0 rounded-xl border-2 border-solid overflow-hidden', compact ? 'aspect-square self-start' : 'h-56',
      status.kind === 'passed' ? 'bg-uct-malla-aprobado-bg border-uct-malla-aprobado-text/60 text-uct-malla-aprobado-text' :
      status.kind === 'planned' ? 'bg-uct-malla-curso-bg border-uct-malla-curso-text/60 text-uct-malla-curso-text' :
      status.kind === 'failed' ? 'bg-uct-danger-text/10 border-uct-danger-text/60 text-uct-base-text' :
      status.kind === 'available' ? 'bg-uct-malla-disponible-bg border-uct-malla-disponible-text/60 text-uct-malla-disponible-text' :
      'bg-uct-card border-uct-text-secondary/60 text-uct-base-text', status.kind === 'blocked' && 'border-dashed border-uct-text-secondary/60 bg-uct-border/70 text-uct-text-secondary dark:bg-uct-bg', selected && 'ring-2 ring-uct-primary/40')}>
      <div className="absolute inset-0 flex min-h-0 min-w-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-1">
        <button type="button" {...holdHandlers} onClick={(event) => { if (event.detail === 0) onDetail(course); }} aria-label={`Consultar requisitos de ${course.code}`} className={cn('min-h-11 min-w-11 text-left text-xs font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary', compact ? 'pl-3 sm:pl-4' : 'pl-5')}>{course.code}</button>
        <span aria-label={`${credits ?? 'Sin confirmar'} créditos${course.credits === null && credits !== null ? ' simulados' : ''}`} className={cn('shrink-0 pt-3 text-xs font-bold tabular-nums', compact ? 'pr-3 sm:pr-4' : 'pr-5')}>{credits ?? '—'} cr{course.credits === null && credits !== null ? '*' : ''}</span>
      </div>
      <button
        type="button"
        aria-label={`${course.code} · ${course.name} · ${status.label}`}
        aria-pressed={readOnly ? undefined : selected}
        aria-disabled={!readOnly && !actionable}
        {...holdHandlers}
        onClick={(event) => { if (event.detail !== 0 && !gesture.allowClick()) return; if (readOnly) { if (event.detail === 0) onDetail(course); return; } if (actionable) { if (planning) planner.toggleSelected(course.code, explore); else planner.togglePassed(course.code); } }}
        className={cn('w-full min-h-0 flex flex-1 flex-col gap-2 text-left hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary transition-colors touch-auto', compact ? 'px-3 pb-3 sm:px-4 sm:pb-4' : 'px-5 pb-5')}
      >
        <span className={cn('min-h-0 shrink line-clamp-5 font-heading font-bold leading-snug wrap-break-word', compact ? 'text-sm' : 'text-base', !planning && selected && 'line-through')}>{course.name}</span>
        {visibleStatus && <span key={visibleStatus} className="malla-feedback mt-auto flex shrink-0 items-center gap-1.5 text-xs font-semibold"><Icon aria-hidden className="size-4 shrink-0" />{visibleStatus}</span>}
        {status.kind === 'blocked' && <MdLockOutline aria-hidden="true" className="mt-auto size-4 shrink-0 self-end text-uct-text-secondary" />}
      </button>
      </div>
      <span aria-hidden="true" onAnimationEnd={(event) => { if (event.animationName === 'malla-hold-fill') gesture.animationEnd(); }} className="malla-hold-progress pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left bg-current" style={{ animationDuration: `${HOLD_MS}ms` }} />
    </motion.article>
  );
}
