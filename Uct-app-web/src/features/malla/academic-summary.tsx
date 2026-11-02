"use client";

import { Dialog } from '@base-ui/react/dialog';
import { MdChevronRight, MdClose, MdMenuBook } from 'react-icons/md';
import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import { creditTotal } from './planner';
import { belongsToMention } from './route-planner';
import type { MallaData } from './malla-data';
import { cn } from '@/lib/utils';
import { academicLoad, academicProgress, recordSnapshot } from './academic-progress';

export function AcademicSummary({ planner }: { planner: MallaData }) {
  const courses = semesters.flatMap(({ courses }) => courses).filter(({ code }) => belongsToMention(code, planner.state, prerequisites));
  const passed = courses.filter(({ code }) => planner.state.progress[code] === 'approved').length;
  const taking = courses.filter(({ code }) => planner.state.progress[code] === 'taking');
  const credits = creditTotal(taking.map(({ code }) => code), courses);
  const stats = { passed, total: courses.length, percent: courses.length ? Math.round(passed / courses.length * 100) : 0, load: credits };
  const load = academicLoad(stats.load.total);
  const record = recordSnapshot(demoStudent, semesters, prerequisites);
  const estimate = academicProgress(record.state, record.options, semesters, prerequisites, record.route);
  const years = estimate.remaining / 2;
  const metrics = [
    { label: 'Avance', value: `${stats.percent}%`, detail: `${stats.passed} de ${stats.total} ramos` },
    { label: 'Egreso', value: `${estimate.partial ? '≥' : ''}${years.toLocaleString('es-CL', { maximumFractionDigits: 1 })}`, detail: `${years === 1 ? 'año' : 'años'}${estimate.partial ? ' · parcial' : ' restantes'}` },
    { label: 'Carga académica', value: `${stats.load.total}/30`, unit: 'SCT', detail: stats.load.partial ? 'Créditos conocidos' : null, badge: true },
  ];

  return <Dialog.Root><section aria-label="Calculadora de progreso académico" className="max-w-lg">
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {metrics.map((metric) => <div key={metric.label} className="relative aspect-square min-h-0 min-w-0 rounded-xl bg-uct-card shadow-sm">
        <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)_1.5rem_2rem] gap-1 p-2 sm:grid-rows-[minmax(0,1fr)_2rem_2rem] sm:p-3">
        <dt className={cn('self-start text-xs sm:text-sm font-medium leading-tight text-uct-text-secondary', metric.badge && 'pr-3')}>{metric.label}</dt>
        <dd className="contents">
          {metric.badge && <Dialog.Trigger aria-label="Mi carga académica: ver ramos en curso" className="absolute inset-0 z-10 cursor-pointer rounded-xl hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"><MdChevronRight aria-hidden className="absolute right-1 top-2 size-4 text-uct-text-secondary sm:top-3" /></Dialog.Trigger>}
          <span className="flex items-baseline gap-x-1 text-xl font-bold leading-6 tabular-nums text-uct-base-text sm:text-2xl sm:leading-8">{metric.value}{metric.unit && <span className="text-xs font-medium">{metric.unit}</span>}</span>
          <span className="flex flex-col items-start gap-1 text-xs text-uct-text-secondary">
            {metric.badge && <span className="flex w-fit max-w-full items-center gap-1 rounded-full bg-uct-primary-light px-1.5 py-0.5 text-xs font-semibold leading-none text-uct-base-text"><span aria-hidden className={cn('size-2 shrink-0 rounded-full', load.color)} />{load.label}</span>}
            {metric.detail && <span className="font-normal leading-snug">{metric.detail}</span>}
          </span>
        </dd>
        </div>
      </div>)}
    </dl>
  </section>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog fixed bottom-0 left-1/2 z-modal flex max-h-[90dvh] w-full max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-t-2xl bg-uct-card text-uct-base-text outline-none sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="malla-dialog-header">
          <div className="flex min-w-0 items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary"><MdMenuBook aria-hidden className="size-6" /></span><div className="min-w-0">
            <Dialog.Title className="font-heading text-xl font-bold">Mi carga académica</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-uct-text-secondary">Ramos en curso · Datos de demostración</Dialog.Description>
          </div></div>
          <Dialog.Close aria-label="Cerrar carga académica" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
        </div>
        <div className="malla-dialog-body">
        {taking.length > 0 ? <>
          <ul className="divide-y divide-uct-border">
            {taking.map((course) => <li key={course.code} className="flex items-start justify-between gap-4 py-4">
              <div className="min-w-0"><h3 className="font-heading text-base font-semibold leading-snug wrap-break-word">{course.name}</h3><p className="mt-1 text-sm text-uct-text-secondary">{course.code} · En curso</p></div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{course.credits === null ? 'SCT por confirmar' : `${course.credits} SCT`}</span>
            </li>)}
          </ul>
          <p className="border-t border-uct-border pt-4 text-sm font-semibold">{taking.length} {taking.length === 1 ? 'ramo' : 'ramos'} · {credits.total} SCT{credits.partial ? ' conocidos' : ''}</p>
        </> : <p className="text-sm text-uct-text-secondary">No tienes ramos en curso registrados.</p>}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
