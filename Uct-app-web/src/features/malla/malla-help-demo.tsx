"use client";

import { useState } from 'react';
import { MdInfoOutline, MdTouchApp, MdTimer } from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/malla';
import { CourseCard } from './course-card';
import { CourseDetail } from './course-detail';
import type { MallaData } from './malla-data';
import { courseRelations } from './next-semester';

export function MallaHelpDemo({ planner }: { planner: MallaData }) {
  const [selected, setSelected] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);
  const example = planner.effectiveCatalog.find(({ code }) => code === 'INFO1165');
  const relation = example && courseRelations(example.code, planner.state, planner.options, planner.semesters, planner.requirements)[0];
  const after = planner.effectiveCatalog.find(({ code }) => code === relation?.code);
  if (!example || !after || !relation) return null;

  return <section aria-labelledby="help-demo-title" className="space-y-4">
    <h3 id="help-demo-title" className="font-heading text-lg font-bold">Prueba con este ramo</h3>
    <div className="space-y-5 rounded-xl bg-uct-bg p-4 sm:p-5">
      <div className="grid items-center gap-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="mx-auto w-52 max-w-full [&_.malla-card]:aspect-auto [&_.malla-card]:overflow-visible [&_.malla-card-content]:static">
          <CourseCard course={example} planner={planner} focused={selected} dimmed={false} desktopDetail onFocus={() => setSelected((current) => !current)} onDetail={setDetail} />
        </div>
        <dl className="grid grid-cols-3 gap-3 text-xs sm:grid-cols-1 sm:text-sm">
          <div><dt className="font-semibold">Arriba</dt><dd className="mt-1 text-uct-text-secondary">Código y créditos</dd></div>
          <div><dt className="font-semibold">Al centro</dt><dd className="mt-1 text-uct-text-secondary">Nombre del ramo</dd></div>
          <div><dt className="font-semibold">Abajo</dt><dd className="mt-1 text-uct-text-secondary">Estado y nota final, si tiene</dd></div>
        </dl>
      </div>
      <div className={cn('min-w-0 rounded-xl border-2 border-dashed p-3', selected ? 'border-uct-malla-desbloqueo-border bg-uct-malla-desbloqueo-bg text-uct-malla-desbloqueo-text' : 'border-uct-text-secondary/60 bg-uct-border/70 text-uct-text-secondary dark:bg-uct-bg')}>
        <p className="text-xs font-semibold">Depende de este ramo</p>
        <p className="mt-2 font-heading text-sm font-bold wrap-break-word">{after.name}</p>
        <p className="mt-1 text-xs">{after.code}</p>
        <p className="mt-3 text-xs font-semibold">{relation.label}</p>
      </div>
      <p role="status" className="text-sm text-uct-text-secondary">{selected ? 'El dorado indica qué ramo depende del seleccionado. Toca de nuevo para quitar el destaque.' : 'Toca la tarjeta de arriba para ver qué ramo habilita.'}</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex items-start gap-3"><MdTouchApp aria-hidden className="mt-0.5 size-7 shrink-0 text-uct-primary-text" /><div><p className="text-sm font-semibold">Un toque: ver qué ramos habilita</p><p className="mt-1 text-sm text-uct-text-secondary">Se destacan el ramo seleccionado y los que habilita. Los demás se oscurecen.</p><p className="mt-2 text-xs text-uct-text-secondary">Teclado: Enter o Espacio.</p></div></div>
      <div className="flex items-start gap-3"><MdTimer aria-hidden className="mt-0.5 size-7 shrink-0 text-uct-primary-text lg:hidden" /><MdInfoOutline aria-hidden className="mt-0.5 hidden size-7 shrink-0 text-uct-primary-text lg:block" /><div><p className="text-sm font-semibold">Abrir detalle</p><p className="mt-1 text-sm text-uct-text-secondary lg:hidden">Mantén presionada la tarjeta durante 0,6 segundos.</p><p className="mt-1 hidden text-sm text-uct-text-secondary lg:block">Selecciona la tarjeta y pulsa «Ver detalle».</p><p className="mt-2 text-xs text-uct-text-secondary">Teclado: F2.</p></div></div>
    </div>
    {detail && <CourseDetail course={detail} planner={planner} onClose={() => setDetail(null)} />}
  </section>;
}
