"use client";

import { MdLockOpen, MdLockOutline } from 'react-icons/md';
import type { Course } from '@/types/malla';
import { periodLabel, type MallaData } from './malla-data';
import { MallaDisclosure } from './malla-disclosure';

type Planner = MallaData;
export function AnnualAvailability({ planner, onDetail }: { planner: Planner; onDetail: (course: Course) => void }) {

  const periods = planner.availability;
  return <section id="ramos-disponibles" aria-labelledby="available-heading" className="scroll-mt-24 space-y-4">
    <h2 id="available-heading" className="font-heading text-lg font-bold">Próximos dos semestres</h2>
    {!periods.length && <p className="text-sm text-uct-text-secondary">Tu cuenta todavía no tiene un período académico guardado.</p>}
    {periods.length > 0 && !planner.options.hasHistory && <p className="text-sm text-uct-text-secondary">Falta tu historial de aprobaciones para calcular qué ramos puedes cursar.</p>}
    <div className="grid items-start gap-y-2 md:grid-cols-2 md:gap-x-6">{periods.map(({ year, term, courses }, index) => {
      const semester = periodLabel(year, term);
      if (courses === null) return <p key={`${year}-${term}`} className="rounded-xl border border-uct-border bg-uct-card p-3 font-heading font-bold">{semester}</p>;
      const availableCount = courses.filter(({ conditional }) => !conditional).length;
      return <MallaDisclosure key={`${year}-${term}`} heading defaultOpen={index === 0} title={
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="font-heading text-base font-bold">{semester}</span>
          <span className="text-xs font-semibold tabular-nums text-uct-text-secondary">
            <span aria-hidden="true">{availableCount}/{courses.length} disponibles</span>
            <span className="sr-only">{availableCount} de {courses.length} ramos disponibles</span>
          </span>
        </span>
      }>
        <div className="p-1 pt-2">
          {courses.length ? <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">{courses.map(({ course, conditional }) => {
            const label = conditional ? 'Aún quedan asignaturas pendientes' : 'Disponible';
            return <li key={course.code}>
              <button type="button" onClick={() => onDetail(course)} aria-label={`${course.name} · ${label} · ${course.credits} créditos. Ver información.`} className={`flex min-h-28 w-full flex-col gap-2 rounded-xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary ${conditional ? 'border-dashed border-uct-text-secondary/60 bg-uct-border/40 text-uct-text-secondary' : 'border-uct-malla-disponible-text/60 bg-uct-malla-disponible-bg text-uct-malla-disponible-text'}`}>
                <span className="flex w-full items-center justify-between gap-2 text-xs"><span>{course.code}</span><span className="shrink-0 tabular-nums">{course.credits} cr</span></span>
                <span className="font-heading text-sm font-bold leading-snug">{course.name}</span>
                <span className="mt-auto flex items-start gap-1.5 text-xs font-semibold">{conditional ? <MdLockOutline aria-hidden className="size-4 shrink-0" /> : <MdLockOpen aria-hidden className="size-4 shrink-0" />}<span>{label}</span></span>
              </button>
            </li>;
          })}</ul> : <p className="text-sm text-uct-text-secondary">No hay ramos disponibles para este semestre.</p>}
        </div>
      </MallaDisclosure>;
    })}</div>
  </section>;
}
