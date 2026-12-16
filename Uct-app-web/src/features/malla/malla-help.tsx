"use client";

import { Dialog } from '@base-ui/react/dialog';
import { MdCalendarToday, MdClose, MdHelpOutline, MdLockOpen, MdLockOutline, MdSwipe, MdSchool } from 'react-icons/md';
import { cn } from '@/lib/utils';
import { periodLabel, type MallaData } from './malla-data';
import { MallaHelpDemo } from './malla-help-demo';

const states = [
  { label: 'Aprobado', detail: 'Aprobación registrada', color: 'border-uct-malla-aprobado-text/60 bg-uct-malla-aprobado-bg text-uct-malla-aprobado-text' },
  { label: 'Reprobado', detail: 'Reprobación registrada', color: 'border-uct-danger-text/60 bg-uct-danger-text/15 text-uct-base-text' },
  { label: 'En curso', detail: 'Aparece en tu horario', color: 'border-uct-malla-curso-text/60 bg-uct-malla-curso-bg text-uct-malla-curso-text' },
  { label: 'Disponible', detail: 'Puedes cursarlo según el registro', color: 'border-uct-malla-disponible-text/60 bg-uct-malla-disponible-bg text-uct-malla-disponible-text' },
  { label: 'Pendiente', detail: 'Aún no lo has cursado', color: 'border-uct-text-secondary/60 bg-uct-card text-uct-text-secondary' },
  { label: 'Estado por confirmar', detail: 'Falta el resultado del ramo en tu historial', color: 'border-uct-text-secondary/60 bg-uct-card text-uct-text-secondary' },
  { label: 'Faltan prerrequisitos', detail: 'Debes aprobar otros ramos primero', color: 'border-dashed border-uct-text-secondary/60 bg-uct-border/70 text-uct-text-secondary dark:bg-uct-bg' },
];
export function MallaHelp({ open, onOpenChange, planner }: { open: boolean; onOpenChange: (open: boolean) => void; planner: MallaData }) {
  const periods = planner.availability;
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog fixed bottom-0 left-1/2 z-modal flex max-h-[90dvh] w-full max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-t-2xl bg-uct-card text-uct-base-text outline-none sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="malla-dialog-header">
          <div className="flex min-w-0 items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary-text"><MdHelpOutline aria-hidden className="size-6" /></span><div className="min-w-0"><Dialog.Title className="font-heading text-xl font-bold">Cómo funciona Mi malla</Dialog.Title><Dialog.Description className="mt-2 text-sm text-uct-text-secondary">Aprende a leer las tarjetas y prueba los gestos.</Dialog.Description></div></div>
          <Dialog.Close aria-label="Cerrar ayuda" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
        </div>
        <div className="malla-dialog-body space-y-8">
          <MallaHelpDemo planner={planner} />
          <section aria-labelledby="help-colors-title" className="space-y-4">
            <h3 id="help-colors-title" className="font-heading text-lg font-bold">Reconoce cada estado</h3>
            <ul className="grid gap-3 min-[360px]:grid-cols-2">{states.map(({ label, detail, color }) => <li key={label} className={cn('min-w-0 rounded-xl border-2 p-3', color)}>
              <p className="text-sm font-semibold">{label}</p><p className="mt-1 text-xs">{detail}</p>
            </li>)}</ul>
            <p className="rounded-xl border-2 border-uct-malla-desbloqueo-border bg-uct-malla-desbloqueo-bg p-3 text-sm text-uct-malla-desbloqueo-text"><strong>El dorado muestra una relación.</strong><span className="mt-1 block">Si faltan otros prerrequisitos, el borde queda discontinuo.</span></p>
          </section>
          {planner.options.hasHistory && periods.length > 0 && <section aria-labelledby="help-periods-title" className="space-y-4">
            <h3 id="help-periods-title" className="font-heading text-lg font-bold">Mira los próximos dos semestres</h3>
            <div className="grid grid-cols-2 gap-3">{periods.map(({ year, term }) => <div key={`${year}-${term}`} className="flex min-w-0 items-start gap-2 rounded-xl bg-uct-primary-light p-3 sm:gap-3 sm:p-4"><MdCalendarToday aria-hidden className="size-5 shrink-0 text-uct-primary-text" /><p className="font-heading text-sm font-semibold">{periodLabel(year, term)}</p></div>)}</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2 rounded-xl border border-uct-malla-disponible-text/60 bg-uct-malla-disponible-bg p-3 text-uct-malla-disponible-text"><MdLockOpen aria-hidden className="mt-0.5 size-5 shrink-0" /><div><p className="text-sm font-semibold">Disponible</p><p className="mt-1 text-xs">Cumples los requisitos para ese período.</p></div></div>
              <div className="flex items-start gap-2 rounded-xl border border-dashed border-uct-text-secondary/60 bg-uct-border/40 p-3 text-uct-text-secondary"><MdLockOutline aria-hidden className="mt-0.5 size-5 shrink-0" /><div><p className="text-sm font-semibold">Asignaturas pendientes</p><p className="mt-1 text-xs">Toca un pendiente en el detalle para destacarlo en la malla.</p></div></div>
            </div>
            <p className="text-sm text-uct-text-secondary">Toca un ramo de esta sección para abrir su información.</p>
            <p className="flex items-start gap-2 text-sm text-uct-text-secondary"><MdSwipe aria-hidden className="size-5 shrink-0" />En la malla, usa las flechas, el selector o desliza hacia los lados para cambiar de semestre.</p>
          </section>}
          <div className="flex items-start gap-3 border-t border-uct-border pt-5"><MdSchool aria-hidden className="size-6 shrink-0 text-uct-primary-text" /><p className="text-sm"><strong>Menciones y requisitos por semestre</strong><span className="mt-1 block text-uct-text-secondary">Algunos ramos exigen aprobar todo hasta cierto semestre. No se marcan en dorado al tocar un ramo; consulta el requisito completo en su detalle.</span></p></div>
          <details className="border-t border-uct-border text-sm">
            <summary className="min-h-11 cursor-pointer py-3 font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary">Avance, PPA y carga académica</summary>
            <dl className="space-y-3 pb-3 text-uct-text-secondary"><div><dt className="font-semibold text-uct-base-text">Avance</dt><dd>Cuántos ramos del registro ya están aprobados.</dd></div><div><dt className="font-semibold text-uct-base-text">PPA</dt><dd>Promedio de las notas finales, ponderado por los créditos SCT de cada ramo. Incluye los ramos reprobados.</dd></div><div><dt className="font-semibold text-uct-base-text">Carga académica</dt><dd>Créditos en curso. Tócala para ver los ramos. Baja: hasta 15; media: hasta 24; alta: hasta 30; sobrecarga: más de 30. Referencia del prototipo, no normativa institucional.</dd></div></dl>
          </details>
          <p className="text-xs text-uct-text-secondary">Solo consulta: no cambia notas ni inscribe ramos. La disponibilidad considera mención, requisitos, créditos conocidos y oferta del período; los datos desconocidos quedan por confirmar.</p>
        </div>
        <div className="malla-dialog-footer"><Dialog.Close className="min-h-11 w-full rounded-xl bg-uct-primary text-sm font-semibold text-primary-foreground hover:bg-uct-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">Entendido</Dialog.Close></div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
