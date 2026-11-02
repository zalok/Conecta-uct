"use client";

import { useEffect, useMemo, useState } from 'react';
import { MdCheckCircle, MdSchedule, MdCancel, MdLockOutline, MdLockOpen } from 'react-icons/md';
import { demoStudent } from '@/mocks/malla-student.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { semesters } from '@/mocks/malla.mock';
import type { Course } from '@/types/malla';
import { cn } from '@/lib/utils';
import { courseStatus, type CourseRelation } from './next-semester';
import { createTapGesture, HOLD_MS } from './press-gesture';
import type { MallaData } from './malla-data';

type Props = {
  course: Course;
  planner: MallaData;
  focused: boolean;
  relation?: CourseRelation;
  prerequisite: boolean;
  dimmed: boolean;
  onFocus: (course: Course) => void;
  onDetail: (course: Course) => void;
  ref?: React.Ref<HTMLButtonElement>;
};

export function CourseCard({ course, planner, focused, relation, prerequisite, dimmed, onFocus, onDetail, ref }: Props) {
  const [holding, setHolding] = useState(false);
  const gesture = useMemo(() => createTapGesture(() => onDetail(course), setHolding), [course, onDetail]);
  const { state, options } = planner;
  const status = courseStatus(course.code, state, options, semesters, prerequisites);
  const dependent = Boolean(relation && !prerequisite && !focused);
  const available = planner.available.some(({ code }) => code === course.code);
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const grade = demoStudent.finalGrades?.[course.code];
  const Icon = status.kind === 'passed' ? MdCheckCircle : status.kind === 'failed' ? MdCancel : status.kind === 'blocked' ? MdLockOutline : MdSchedule;
  const RelationIcon = relation?.kind === 'blocked' ? MdLockOutline : relation?.kind === 'other-term' ? MdSchedule : MdLockOpen;

  useEffect(() => {
    const cancel = () => gesture.cancel();
    document.addEventListener('scroll', cancel, true);
    window.addEventListener('blur', cancel);
    return () => { cancel(); document.removeEventListener('scroll', cancel, true); window.removeEventListener('blur', cancel); };
  }, [gesture]);

  return <button
    ref={ref}
    type="button"
    aria-pressed={focused}
    aria-keyshortcuts="F2"
    data-holding={holding || undefined}
    data-dimmed={dimmed || undefined}
    data-dependent={dependent ? relation?.kind : undefined}
    aria-label={`${course.code} · ${course.name} · ${status.label}${grade !== undefined ? ` · Nota ficticia ${grade.toFixed(1)}` : ''}${available ? ' · Disponible para el próximo semestre' : ''}${prerequisite ? ' · Prerrequisito del ramo seleccionado' : relation ? ` · Dependiente del ramo seleccionado · ${relation.label}` : ''}`}
    onPointerDown={(event) => {
      if (!event.isPrimary || event.button !== 0) { gesture.cancel(); return; }
      gesture.start(event.clientX, event.clientY);
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={(event) => gesture.move(event.clientX, event.clientY)}
    onPointerUp={() => gesture.release()}
    onPointerCancel={() => gesture.cancel()}
    onLostPointerCapture={() => gesture.lostCapture()}
    onBlur={() => gesture.cancel()}
    onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => { if (event.key === 'F2') { event.preventDefault(); onDetail(course); } }}
    onClick={(event) => { if (event.detail === 0 || gesture.allowClick()) onFocus(course); }}
    className={cn('malla-card relative aspect-square min-h-11 w-full min-w-0 self-start overflow-hidden rounded-xl border-2 text-left touch-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
      dependent ? 'bg-uct-malla-desbloqueo-bg border-uct-malla-desbloqueo-border text-uct-malla-desbloqueo-text' :
      status.kind === 'passed' ? 'bg-uct-malla-aprobado-bg border-uct-malla-aprobado-text/60 text-uct-malla-aprobado-text' :
      status.kind === 'taking' ? 'bg-uct-malla-curso-bg border-uct-malla-curso-text/60 text-uct-malla-curso-text' :
      status.kind === 'failed' ? 'bg-uct-danger-text/15 dark:bg-uct-danger-text/10 border-uct-danger-text/60 text-uct-base-text' :
      status.kind === 'available' ? 'bg-uct-malla-disponible-bg border-uct-malla-disponible-text/60 text-uct-malla-disponible-text' :
      'bg-uct-card border-uct-text-secondary/60 text-uct-text-secondary',
      !dependent && status.kind === 'blocked' && 'border-dashed bg-uct-border/70 dark:bg-uct-bg',
      dependent && relation?.kind === 'blocked' && 'border-dashed',
      focused && 'outline-2 outline-offset-2 outline-uct-primary',
      prerequisite && 'outline-2 -outline-offset-6 outline-uct-primary')}
  >
    <span className="absolute inset-0 flex min-h-0 flex-col gap-1.5 p-3 sm:p-4">
      <span className="flex shrink-0 items-center justify-between gap-1 text-xs font-medium"><span className="flex items-center gap-1">{course.code}{relation && <RelationIcon aria-hidden title={relation.label} className="size-4 shrink-0" />}</span><span className="tabular-nums font-bold">{credits ?? '—'} cr{course.credits === null && credits !== null ? '*' : ''}</span></span>
      <span className="min-h-0 line-clamp-5 font-heading text-sm font-bold leading-snug wrap-break-word">{course.name}</span>
      <span className="mt-auto flex shrink-0 flex-col gap-1 text-xs font-semibold">
        <span className="flex flex-wrap items-center justify-between gap-1"><span className="flex items-center gap-1"><Icon aria-hidden className="size-4 shrink-0" />{status.label}</span>{grade !== undefined && <span className="font-bold tabular-nums">{grade.toFixed(1)}</span>}</span>
        {prerequisite && <span className="flex items-center gap-1">Prerrequisito</span>}
        {available && status.kind === 'failed' && <span>Disponible</span>}
      </span>
    </span>
    <span aria-hidden="true" className="malla-hold-progress pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 origin-left bg-current" style={{ animationDuration: `${HOLD_MS}ms` }} />
  </button>;
}
