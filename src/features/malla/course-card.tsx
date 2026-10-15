"use client";

import { useEffect, useMemo, type Ref } from 'react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';
import { MdCheckCircle, MdInfoOutline, MdLockOutline, MdSchedule, MdAddCircleOutline } from 'react-icons/md';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import type { Course } from '@/types/malla';
import { cn } from '@/lib/utils';
import { canSelect, eligibility } from './planner';
import { futureAvailable, offeredIn } from './route-planner';
import { semesters } from '@/mocks/malla.mock';
import { courseTypeLabels, courseTypes } from './course-types';
import { createPressGesture } from './press-gesture';
import type { useMallaPlanner } from './use-malla-planner';

type Planner = ReturnType<typeof useMallaPlanner>;
interface Props {
  course: Course;
  planner: Planner;
  planning: boolean;
  explore?: boolean;
  onDetail: (course: Course) => void;
  ref?: Ref<HTMLElement>;
}

export function courseStatus(code: string, planner: Planner) {
  const { state, options, planningState } = planner;
  if (state.progress[code] === 'approved') return { label: 'Aprobado', kind: 'passed' as const };
  if (state.progress[code] === 'taking') return { label: 'Cursando', kind: 'planned' as const };
  if (options.assumedPassed?.includes(code)) return { label: 'Pasado en simulación', kind: 'passed' as const };
  if (state.selected.includes(code)) return { label: 'Seleccionado', kind: 'planned' as const };
  if (options.futureSelected?.includes(code)) return { label: 'En ruta futura', kind: 'planned' as const };
  const rule = prerequisites[code];
  if (rule?.mention && rule.mention !== state.mention) return { label: 'Otra mención', kind: 'blocked' as const };
  const available = eligibility(code, planningState.progress, prerequisites, state.mention);
  if (available === 'unknown') return { label: 'Requisitos por confirmar', kind: 'blocked' as const };
  if (available === 'blocked') return futureAvailable(code, state, prerequisites, options)
    ? { label: 'Habilitado en ruta futura', kind: 'planned' as const }
    : { label: 'Requisito pendiente', kind: 'blocked' as const };
  if (state.progress[code] === 'failed') return { label: offeredIn(code, semesters, options.startTerm) ? 'Reprobado · disponible' : 'Reprobado · próxima oferta', kind: 'available' as const };
  return offeredIn(code, semesters, options.startTerm)
    ? { label: 'Disponible', kind: 'available' as const }
    : { label: 'Próxima oferta', kind: 'available' as const };
}

export function CourseCard({ course, planner, planning, explore = false, onDetail, ref }: Props) {
  const present = useIsPresent();
  const reducedMotion = useReducedMotion();
  const { state, options, planningState } = planner;
  const status = courseStatus(course.code, planner);
  const selected = planning ? state.selected.includes(course.code) || Boolean(options.futureSelected?.includes(course.code)) : Boolean(options.assumedPassed?.includes(course.code));
  const actionable = selected || (planning
    ? futureAvailable(course.code, state, prerequisites, options) && (explore || offeredIn(course.code, semesters, options.startTerm))
    : canSelect(course.code, planningState, prerequisites));
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const recommendation = planning && !explore ? planner.recommendations.find(({ code }) => code === course.code) : undefined;
  const Icon = status.kind === 'passed' ? MdCheckCircle : status.kind === 'planned' ? MdSchedule : status.kind === 'blocked' ? MdLockOutline : MdAddCircleOutline;
  const gesture = useMemo(() => createPressGesture(() => onDetail(course), (callback, duration) => window.setTimeout(callback, duration), (timer) => window.clearTimeout(timer)), [onDetail, course]);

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
    <motion.article ref={ref} inert={!present} layout={planning && !explore && !reducedMotion ? 'position' : false} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className={cn('malla-card rounded-xl border overflow-hidden',
      status.kind === 'passed' ? 'bg-uct-malla-aprobado-bg border-uct-malla-aprobado-border text-uct-malla-aprobado-text' :
      status.kind === 'planned' ? 'bg-uct-malla-curso-bg border-uct-malla-curso-border text-uct-malla-curso-text' :
      'bg-uct-card border-uct-border text-uct-base-text', selected && 'ring-2 ring-uct-primary/40')}>
      <button
        type="button"
        aria-label={`${course.code} · ${course.name} · ${status.label}`}
        aria-pressed={selected}
        aria-disabled={!actionable}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) { gesture.cancel(); return; }
          event.currentTarget.setPointerCapture(event.pointerId);
          gesture.start(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => gesture.move(event.clientX, event.clientY)}
        onPointerUp={() => gesture.release()}
        onPointerCancel={() => gesture.cancel()}
        onLostPointerCapture={() => gesture.cancel()}
        onPointerLeave={() => gesture.cancel()}
        onBlur={() => gesture.cancel()}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => { if ((event.detail === 0 || gesture.allowClick()) && actionable) { if (planning) planner.toggleSelected(course.code, explore); else planner.togglePassed(course.code); } }}
        className="w-full p-5 text-left space-y-2 hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary transition-colors touch-auto"
      >
        <span className="block text-xs font-medium">{courseTypeLabels[courseTypes[course.code]]}</span>
        <span className={cn('block font-heading font-bold text-base leading-snug', !planning && selected && 'line-through')}>{course.name}</span>
        <span className="block text-xs tabular-nums">{course.code} · {credits ?? '—'} créditos{course.credits === null && credits !== null ? ' simulados' : ''}</span>
        <span key={status.label} className="malla-feedback flex items-center gap-1.5 text-xs font-semibold"><Icon aria-hidden className="size-4 shrink-0" />{status.label}</span>
        {recommendation && <span className="block text-xs leading-relaxed">{recommendation.immediate.length ? `Al aprobar, habilita ${recommendation.immediate.length} ramo(s).` : `Aporta a ${recommendation.downstream} ramo(s) posteriores.`}{recommendation.overdue ? ' Pendiente de un semestre anterior.' : ''}</span>}
      </button>
      <button type="button" onClick={() => onDetail(course)} aria-label={`Ver detalle de ${course.code}`} className="flex items-center justify-center gap-1.5 w-full min-h-11 border-t border-current/15 text-xs font-medium hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary">
        <MdInfoOutline aria-hidden className="size-4" /> Ver requisitos y detalle
      </button>
    </motion.article>
  );
}
