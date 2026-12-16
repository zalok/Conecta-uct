"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { MdSubdirectoryArrowRight } from 'react-icons/md';
import type { Course } from '@/types/malla';
import { cn } from '@/lib/utils';
import { courseStatus, type CourseRelation } from './next-semester';
import { createTapGesture, HOLD_MS } from './press-gesture';
import type { MallaData } from './malla-data';

const desktop = '(min-width: 64rem)';

type Props = {
  course: Course;
  planner: MallaData;
  focused: boolean;
  relation?: CourseRelation;
  dimmed: boolean;
  onFocus: (course: Course) => void;
  onDetail: (course: Course) => void;
  desktopDetail?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
};

export function CourseCard({ course, planner, focused, relation, dimmed, onFocus, onDetail, desktopDetail, ref }: Props) {
  const [holding, setHolding] = useState(false);
  const lastPointerTypeRef = useRef('');
  const gesture = useMemo(() => createTapGesture(() => {
    if (!window.matchMedia(desktop).matches) onDetail(course);
  }, setHolding), [course, onDetail]);
  const { state, options } = planner;
  const status = courseStatus(course.code, state, options, planner.semesters, planner.requirements);
  const dependent = Boolean(relation && !focused);
  const available = status.kind !== 'failed' && planner.available.some(({ code }) => code === course.code);
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const grade = planner.finalGrades?.[course.code];
  const palette = dependent ? 'bg-uct-malla-desbloqueo-bg border-uct-malla-desbloqueo-border text-uct-malla-desbloqueo-text' :
    status.kind === 'passed' ? 'bg-uct-malla-aprobado-bg border-uct-malla-aprobado-text/60 text-uct-malla-aprobado-text' :
    status.kind === 'taking' ? 'bg-uct-malla-curso-bg border-uct-malla-curso-text/60 text-uct-malla-curso-text' :
    status.kind === 'failed' ? 'bg-uct-danger-text/15 dark:bg-uct-malla-reprobado-bg border-uct-danger-text/60 text-uct-base-text dark:text-uct-malla-reprobado-text' :
    status.kind === 'available' ? 'bg-uct-malla-disponible-bg border-uct-malla-disponible-text/60 text-uct-malla-disponible-text' :
    'bg-uct-card border-uct-text-secondary/60 text-uct-text-secondary';

  useEffect(() => {
    const cancel = () => gesture.cancel();
    document.addEventListener('scroll', cancel, true);
    window.addEventListener('blur', cancel);
    return () => { cancel(); document.removeEventListener('scroll', cancel, true); window.removeEventListener('blur', cancel); };
  }, [gesture]);

  const card = <button
    ref={ref}
    type="button"
    aria-pressed={focused}
    aria-keyshortcuts="F2"
    data-course-code={course.code}
    data-holding={holding || undefined}
    data-dimmed={dimmed || undefined}
    data-dependent={dependent ? relation?.kind : undefined}
    aria-label={`${course.code} · ${course.name} · ${status.label}${grade !== undefined ? ` · Nota final ${grade.toFixed(1)}` : ''}${available ? ' · Disponible para el próximo semestre' : ''}${relation ? ` · Dependiente del ramo seleccionado · ${relation.label}` : ''}`}
    onPointerDown={(event) => {
      lastPointerTypeRef.current = event.pointerType;
      if (!event.isPrimary || event.button !== 0) { gesture.cancel(); return; }
      gesture.start(event.clientX, event.clientY, !window.matchMedia(desktop).matches);
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={(event) => gesture.move(event.clientX, event.clientY)}
    onPointerUp={() => gesture.release()}
    onPointerCancel={() => gesture.cancel()}
    onLostPointerCapture={() => gesture.lostCapture()}
    onBlur={() => gesture.cancel()}
    onContextMenu={(event) => {
      if (lastPointerTypeRef.current === 'touch' || lastPointerTypeRef.current === 'pen') {
        event.preventDefault();
      }
    }}
    onKeyDown={(event) => { if (event.key === 'F2') { event.preventDefault(); onDetail(course); } }}
    onClick={(event) => { if (event.detail === 0 || gesture.allowClick()) onFocus(course); }}
    className={cn('malla-card relative aspect-square min-h-11 w-full min-w-0 self-start overflow-hidden rounded-xl border-2 text-left touch-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
      palette,
      !dependent && status.kind === 'blocked' && 'border-dashed bg-uct-border/70 dark:bg-uct-bg',
      dependent && relation?.kind === 'blocked' && 'border-dashed',
      focused && 'outline-2 outline-offset-2 outline-uct-primary')}
  >
    <span className="malla-card-content absolute inset-0 flex min-h-0 flex-col gap-1.5 p-3 sm:p-4">
      <span className="malla-card-meta flex shrink-0 items-center justify-between gap-1 text-xs font-medium"><span>{course.code}</span><span className="tabular-nums font-bold">{credits ?? '—'} cr{course.credits === null && credits !== null ? '*' : ''}</span></span>
      <span className="malla-card-name min-h-0 line-clamp-5 font-heading text-sm font-bold leading-snug wrap-break-word">{course.name}</span>
      <span className="malla-card-status mt-auto flex shrink-0 flex-col gap-1 text-xs font-semibold">
        {dependent && relation && (
          <span className="inline-flex items-center gap-0.5 text-(length:--uct-font-size-10) font-bold leading-none">
            <MdSubdirectoryArrowRight aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">
              {relation.kind === 'blocked' ? 'Depende' : 'Habilita'}
            </span>
          </span>
        )}
        <span className="flex flex-wrap items-center justify-between gap-1">
          <span>{status.label}</span>
          {grade !== undefined && <span className="font-bold tabular-nums">{grade.toFixed(1)}</span>}
        </span>
      </span>
    </span>
    <span aria-hidden="true" className="malla-hold-progress pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 origin-left bg-current lg:hidden" style={{ animationDuration: `${HOLD_MS}ms` }} />
  </button>;

  if (!desktopDetail) return card;

  return <div className="malla-card-slot relative grid min-w-0">
    {card}
    {focused && <button
      type="button"
      aria-label={`Ver detalle de ${course.name}`}
      aria-haspopup="dialog"
      onClick={() => onDetail(course)}
      className={cn('malla-card-detail hidden border-t text-center text-xs font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current lg:block', palette,
        status.kind === 'blocked' && 'bg-uct-border/70 dark:bg-uct-bg')}
    >
      Ver detalle
    </button>}
  </div>;
}
