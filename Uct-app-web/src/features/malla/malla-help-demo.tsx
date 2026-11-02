"use client";

import { useMemo, useState } from 'react';
import { MdCheckCircle, MdLockOutline, MdTouchApp, MdTimer } from 'react-icons/md';
import { cn } from '@/lib/utils';
import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import type { Course } from '@/types/malla';
import { CourseCard } from './course-card';
import { CourseDetail } from './course-detail';
import { catalog, getMallaData } from './malla-data';
import { courseRelations, prerequisiteCodes } from './next-semester';

const example = catalog.find(({ code }) => code === 'INFO1165')!;

export function MallaHelpDemo() {
  const planner = useMemo(() => getMallaData(), []);
  const [selected, setSelected] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);
  const required = prerequisiteCodes(example.code, planner.state, semesters, prerequisites);
  const dependents = courseRelations(example.code, planner.state, planner.options, semesters, prerequisites);
  const before = catalog.find(({ code }) => code === required[0])!;
  const after = catalog.find(({ code }) => code === dependents[0].code)!;

  return <section aria-labelledby="help-demo-title" className="space-y-4">
    <h3 id="help-demo-title" className="font-heading text-lg font-bold">Prueba con este ramo</h3>
    <div className="space-y-5 rounded-xl bg-uct-bg p-4 sm:p-5">
      <div className="grid items-center gap-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="mx-auto w-52 max-w-full">
          <CourseCard course={example} planner={planner} focused={selected} prerequisite={false} dimmed={false} onFocus={() => setSelected((current) => !current)} onDetail={setDetail} />
        </div>
        <dl className="grid grid-cols-3 gap-3 text-xs sm:grid-cols-1 sm:text-sm">
          <div><dt className="font-semibold">Arriba</dt><dd className="mt-1 text-uct-text-secondary">Código y créditos</dd></div>
          <div><dt className="font-semibold">Al centro</dt><dd className="mt-1 text-uct-text-secondary">Nombre del ramo</dd></div>
          <div><dt className="font-semibold">Abajo</dt><dd className="mt-1 text-uct-text-secondary">Estado y nota final, si tiene</dd></div>
        </dl>
      </div>
      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <div className={cn('min-w-0 rounded-xl border-2 bg-uct-malla-aprobado-bg p-3 text-uct-malla-aprobado-text', selected ? 'border-uct-primary outline-2 -outline-offset-6 outline-uct-primary' : 'border-uct-malla-aprobado-text/60')}>
          <p className="text-xs font-semibold">Necesitas aprobar</p>
          <p className="mt-2 font-heading text-sm font-bold wrap-break-word">{before.name}</p>
          <p className="mt-1 text-xs">{before.code}</p>
          <p className="mt-3 flex items-center gap-1 text-xs font-semibold"><MdCheckCircle aria-hidden className="size-4 shrink-0" />Ya aprobado</p>
        </div>
        <div className={cn('min-w-0 rounded-xl border-2 border-dashed p-3', selected ? 'border-uct-malla-desbloqueo-border bg-uct-malla-desbloqueo-bg text-uct-malla-desbloqueo-text' : 'border-uct-text-secondary/60 bg-uct-border/70 text-uct-text-secondary dark:bg-uct-bg')}>
          <p className="text-xs font-semibold">Depende de este ramo</p>
          <p className="mt-2 font-heading text-sm font-bold wrap-break-word">{after.name}</p>
          <p className="mt-1 text-xs">{after.code}</p>
          <p className="mt-3 flex items-start gap-1 text-xs font-semibold"><MdLockOutline aria-hidden className="size-4 shrink-0" /><span className="min-w-0 wrap-break-word">Faltan prerrequisitos</span></p>
        </div>
      </div>
      <p role="status" className="text-sm text-uct-text-secondary">{selected ? 'Contorno azul: prerrequisito. Dorado: dependiente directo. Toca de nuevo para quitar el destaque.' : 'Toca la tarjeta de arriba para destacar sus relaciones.'}</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex items-start gap-3"><MdTouchApp aria-hidden className="mt-0.5 size-7 shrink-0 text-uct-primary" /><div><p className="text-sm font-semibold">Un toque: ver relaciones</p><p className="mt-1 text-sm text-uct-text-secondary">Se destaca el ramo y se oscurecen los que no están relacionados.</p><p className="mt-2 text-xs text-uct-text-secondary">Teclado: Enter o Espacio.</p></div></div>
      <div className="flex items-start gap-3"><MdTimer aria-hidden className="mt-0.5 size-7 shrink-0 text-uct-primary" /><div><p className="text-sm font-semibold">Mantén: abrir detalle</p><p className="mt-1 text-sm text-uct-text-secondary">Espera a que se llene la barra: 0,6 segundos. También puedes probarlo aquí.</p><p className="mt-2 text-xs text-uct-text-secondary">Teclado: F2.</p></div></div>
    </div>
    {detail && <CourseDetail course={detail} planner={planner} viewedSemester={6} onClose={() => setDetail(null)} />}
  </section>;
}
