"use client";

import { useCallback, useState } from 'react';
import { MdLockOpen, MdLockOutline } from 'react-icons/md';
import type { Course } from '@/types/malla';
import { periodLabel, type MallaData } from './malla-data';
import { MallaDisclosure } from './malla-disclosure';
import { pendingAssignmentsLabel } from './next-semester';

export function AnnualAvailability({ planner, onDetail }: { planner: MallaData; onDetail: (course: Course, pendingCodes?: string[]) => void }) {

  const periods = planner.availability;
  const [sideBySide, setSideBySide] = useState(false);
  const [openPeriods, setOpenPeriods] = useState<Record<string, boolean>>({});
  const observeColumns = useCallback((grid: HTMLDivElement | null) => {
    if (!grid) return;
    const sync = () => setSideBySide(getComputedStyle(grid).gridTemplateColumns.split(' ').length === 2);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);
  return <section id="ramos-disponibles" aria-labelledby="available-heading" className="@container scroll-mt-24 space-y-4">
    <h2 data-tour="malla-next" id="available-heading" className="font-heading text-lg font-bold">Próximos dos semestres</h2>
    {!periods.length && <p className="text-sm text-uct-text-secondary">Tu cuenta todavía no tiene un período académico guardado.</p>}
    {periods.length > 0 && !planner.options.hasHistory && <p className="text-sm text-uct-text-secondary">Falta tu historial de aprobaciones para calcular qué ramos puedes cursar.</p>}
    <div ref={observeColumns} className="grid min-w-0 grid-cols-1 items-start gap-y-2 @min-[44rem]:grid-cols-2 @min-[44rem]:gap-x-5">{periods.map(({ year, term, courses }, index) => {
      const semester = periodLabel(year, term);
      if (courses === null) return <p key={`${year}-${term}`} className="rounded-xl border border-uct-border bg-uct-card p-3 font-heading font-bold">{semester}</p>;
      const availableCount = courses.filter(({ conditional }) => !conditional).length;
      const periodKey = `${year}-${term}`;
      const ordered = [...courses].sort((a, b) => Number(a.conditional) - Number(b.conditional));
      return <MallaDisclosure key={periodKey} heading className="min-w-0 md:rounded-xl md:border md:border-uct-border md:bg-uct-card md:px-3 md:py-1" open={openPeriods[periodKey] ?? (index === 0 || sideBySide)} onOpenChange={(open) => setOpenPeriods((previous) => ({ ...previous, [periodKey]: open }))} title={
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="font-heading text-base font-bold">{semester}</span>
          <span className="text-xs font-semibold tabular-nums text-uct-text-secondary">
            <span aria-hidden="true">{availableCount}/{courses.length} disponibles</span>
            <span className="sr-only">{availableCount} de {courses.length} ramos disponibles</span>
          </span>
        </span>
      }>
        <div className="p-1 pt-2">
          {courses.length ? <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 md:gap-1.5">{ordered.map(({ course, conditional, pendingCodes }) => {
            const label = conditional ? pendingAssignmentsLabel(pendingCodes.length) : 'Disponible';
            const credits = course.credits === null ? 'Créditos por confirmar' : `${course.credits} cr`;
            return <li key={course.code}>
              <button type="button" onClick={() => onDetail(course, conditional ? pendingCodes : undefined)} aria-haspopup="dialog" aria-label={`${course.name} · ${label} · ${course.credits === null ? credits : `${course.credits} créditos`}. Ver información.`} className={`flex min-h-28 w-full flex-col gap-2 rounded-xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary md:grid md:min-h-11 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-3 md:gap-y-1 md:rounded-lg md:px-3 md:py-2.5 ${conditional ? 'border-dashed border-uct-text-secondary/60 bg-uct-border/40 text-uct-text-secondary' : 'border-uct-malla-disponible-text/60 bg-uct-malla-disponible-bg text-uct-malla-disponible-text'}`}>
                <span className="flex w-full items-center justify-between gap-2 text-xs md:contents"><span className="md:col-start-2 md:row-start-2 md:text-right">{course.code}</span><span className="shrink-0 tabular-nums md:col-start-2 md:row-start-1 md:max-w-24 md:text-right">{credits}</span></span>
                <span className="font-heading text-sm font-bold leading-snug wrap-anywhere md:col-start-1 md:row-start-1">{course.name}</span>
                <span className="mt-auto flex items-start gap-1.5 text-xs font-semibold">{conditional ? <MdLockOutline aria-hidden className="size-4 shrink-0" /> : <MdLockOpen aria-hidden className="size-4 shrink-0" />}<span>{label}</span></span>
              </button>
            </li>;
          })}</ul> : <p className="text-sm text-uct-text-secondary">No hay ramos disponibles para este semestre.</p>}
        </div>
      </MallaDisclosure>;
    })}</div>
  </section>;
}
