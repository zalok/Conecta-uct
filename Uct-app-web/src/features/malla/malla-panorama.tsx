"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdAdd, MdRemove, MdFitScreen, MdClose } from 'react-icons/md';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import type { Course } from '@/types/malla';
import { cn } from '@/lib/utils';
import { belongsToMention } from './route-planner';
import { boundViewport, moveViewport, viewportPoint, type Point, type Viewport } from './panorama-viewport';

const width = 1488;
const height = 1024;
const labels = { approved: 'Aprobado', taking: 'En curso', failed: 'Reprobado', pending: 'Pendiente' };
const control = 'min-h-11 min-w-11 rounded-xl px-3 text-sm font-semibold hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-40';
const center = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function MallaPanorama({ onDetail, onClose }: { onDetail: (course: Course) => void; onClose: () => void }) {
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const origin = useRef<Point | null>(null);
  const dragged = useRef(false);
  const pose = useRef<Viewport>({ x: 0, y: 0, scale: 1 });
  const minimum = useRef(0.2);
  const [minScale, setMinScale] = useState(0.2);
  const [view, setView] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const [smooth, setSmooth] = useState(false);

  const update = useCallback((next: Viewport, animate = false) => {
    const element = area.current;
    if (!element) return;
    pose.current = boundViewport(next, element.clientWidth, element.clientHeight, width, height);
    setSmooth(animate);
    setView(pose.current);
  }, []);
  const fit = useCallback((animate = false) => {
    const element = area.current;
    if (!element) return;
    minimum.current = Math.min(element.clientWidth / width, element.clientHeight / height, 1);
    setMinScale(minimum.current);
    update({ x: 0, y: 0, scale: minimum.current }, animate);
  }, [update]);
  function zoom(factor: number) {
    const element = area.current;
    if (!element) return;
    const midpoint = { x: element.clientWidth / 2, y: element.clientHeight / 2 };
    update(moveViewport(pose.current, midpoint, midpoint, Math.max(minimum.current, Math.min(2, pose.current.scale * factor))), true);
  }

  function stopAnimation() {
    if (!smooth || !canvas.current) return;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(canvas.current).transform);
    update({ x: matrix.m41, y: matrix.m42, scale: matrix.a });
  }

  // El portal puede montar después del efecto del componente: observar al recibir el nodo.
  const attachArea = useCallback((element: HTMLDivElement | null) => {
    area.current = element;
    if (!element) return;
    const observer = new ResizeObserver(() => fit());
    observer.observe(element);
    return () => {
      observer.disconnect();
      area.current = null;
    };
  }, [fit]);

  useEffect(() => {
    const cancel = () => { pointers.current.clear(); origin.current = null; dragged.current = true; };
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('blur', cancel);
    };
  }, []);

  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal>
    <Dialog.Popup className="malla-panorama fixed inset-0 z-50 flex flex-col overflow-hidden bg-uct-bg text-uct-base-text outline-none">
    <Dialog.Title className="sr-only">Mi malla en pantalla completa</Dialog.Title>
    <Dialog.Description className="sr-only">Malla por años y semestres. Amplía con dos dedos o los controles y toca un ramo para consultar su detalle.</Dialog.Description>
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-uct-border px-3 py-2">
      <p className="text-xs text-uct-text-secondary">Amplía con dos dedos o los controles · Arrastra · Toca un ramo</p>
      <div className="flex items-center gap-1" role="group" aria-label="Controles de la malla">
        <button type="button" className={control} aria-label="Alejar malla" disabled={view.scale <= minScale} onClick={() => zoom(1 / 1.25)}><MdRemove aria-hidden className="size-5" /></button>
        <output className="w-12 text-center text-xs tabular-nums" aria-label="Nivel de zoom">{Math.round(view.scale * 100)}%</output>
        <button type="button" className={control} aria-label="Acercar malla" disabled={view.scale >= 2} onClick={() => zoom(1.25)}><MdAdd aria-hidden className="size-5" /></button>
        <button type="button" className={control} aria-label="Ajustar malla completa" onClick={() => fit(true)}><MdFitScreen aria-hidden className="size-5" /></button>
        <button type="button" className={control} aria-label="Volver a vista por semestre" onClick={onClose}><MdClose aria-hidden className="size-5" /></button>
      </div>
    </header>
    <div ref={attachArea} role="region" aria-label="Malla por años y semestres. Usa las flechas para desplazar y más o menos para ampliar." tabIndex={0}
      className="relative min-h-0 flex-1 overflow-hidden touch-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary"
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const deltas: Record<string, Point> = { ArrowLeft: { x: 60, y: 0 }, ArrowRight: { x: -60, y: 0 }, ArrowUp: { x: 0, y: 60 }, ArrowDown: { x: 0, y: -60 } };
        const delta = deltas[event.key];
        if (delta) { event.preventDefault(); update({ ...pose.current, x: pose.current.x + delta.x, y: pose.current.y + delta.y }); }
        if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.25); }
        if (event.key === '-') { event.preventDefault(); zoom(1 / 1.25); }
        if (event.key === '0') { event.preventDefault(); fit(true); }
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        stopAnimation();
        const rect = event.currentTarget.getBoundingClientRect();
        const point = viewportPoint(rect, { x: event.clientX, y: event.clientY }, window.matchMedia('(orientation: portrait)').matches);
        if (!pointers.current.size) { dragged.current = false; origin.current = point; }
        pointers.current.set(event.pointerId, point);
        if (pointers.current.size > 1) dragged.current = true;
        // Captura en el botón original para conservar su click al terminar un toque.
        (event.target as HTMLElement).setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!pointers.current.has(event.pointerId)) return;
        const before = [...pointers.current.values()];
        const previous = pointers.current.get(event.pointerId)!;
        const rect = event.currentTarget.getBoundingClientRect();
        const point = viewportPoint(rect, { x: event.clientX, y: event.clientY }, window.matchMedia('(orientation: portrait)').matches);
        pointers.current.set(event.pointerId, point);
        if (origin.current && distance(origin.current, point) > 6) dragged.current = true;
        if (before.length === 1 && dragged.current) update({ ...pose.current, x: pose.current.x + point.x - previous.x, y: pose.current.y + point.y - previous.y });
        if (before.length === 2) {
          const after = [...pointers.current.values()];
          const ratio = distance(after[0], after[1]) / Math.max(1, distance(before[0], before[1]));
          update(moveViewport(pose.current, center(before[0], before[1]), center(after[0], after[1]), Math.max(minimum.current, Math.min(2, pose.current.scale * ratio))));
        }
      }}
      onPointerUp={(event) => { pointers.current.delete(event.pointerId); }}
      onPointerCancel={(event) => { pointers.current.delete(event.pointerId); dragged.current = true; }}
      onLostPointerCapture={(event) => { pointers.current.delete(event.pointerId); }}
      onClickCapture={(event) => { if (event.detail !== 0 && dragged.current) { event.preventDefault(); event.stopPropagation(); } }}>
      <div ref={canvas} className={cn('absolute left-0 top-0 grid origin-top-left grid-cols-5 gap-2 p-2', smooth && 'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out')} style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
        {Array.from({ length: 5 }, (_, year) => <section key={year} aria-label={`Año ${year + 1}`} className="min-w-0">
          <h3 className="rounded-t-xl bg-uct-primary py-2 text-center font-heading text-lg font-bold text-primary-foreground">{['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'][year]} año</h3>
          <div className="grid grid-cols-2 gap-1">
            {semesters.slice(year * 2, year * 2 + 2).map((semester) => <section key={semester.semester} aria-label={`Semestre ${semester.semester}`}>
              <h4 className="mb-1 bg-uct-primary-light py-1 text-center text-sm font-bold">Semestre {semester.semester}</h4>
              <div className="grid auto-rows-[112px] gap-1">
                {semester.courses.filter(({ code }) => belongsToMention(code, demoStudent, prerequisites)).map((course, index) => {
                  const status = demoStudent.progress[course.code] ?? 'pending';
                  return <button key={course.code} type="button" onClick={() => onDetail(course)}
                    onFocus={(event) => {
                      // Al recorrer con Tab, acerca y centra el ramo para leerlo.
                      if (!event.currentTarget.matches(':focus-visible')) return;
                      stopAnimation();
                      const rect = event.currentTarget.getBoundingClientRect();
                      const container = area.current!.getBoundingClientRect();
                      const point = viewportPoint(container, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, window.matchMedia('(orientation: portrait)').matches);
                      update(moveViewport(pose.current, point, { x: area.current!.clientWidth / 2, y: area.current!.clientHeight / 2 }, Math.max(1, pose.current.scale)));
                    }}
                    aria-label={`${course.code} · ${course.name} · ${labels[status]} · ${course.credits ?? 'Sin confirmar'} créditos`}
                    style={{ gridRow: course.row ?? index + 1 }}
                    className={cn('flex min-w-0 flex-col rounded-lg border-2 p-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
                      status === 'approved' ? 'bg-uct-malla-aprobado-bg border-uct-malla-aprobado-text/60 text-uct-malla-aprobado-text' :
                      status === 'taking' ? 'bg-uct-malla-curso-bg border-uct-malla-curso-text/60 text-uct-malla-curso-text' :
                      status === 'failed' ? 'bg-uct-danger-text/10 border-uct-danger-text/60 text-uct-base-text' : 'bg-uct-card border-uct-text-secondary/60 text-uct-base-text')}>
                    <span className="text-xs font-bold">{course.code}</span>
                    <span className="line-clamp-4 text-xs leading-tight">{course.name}</span>
                    <span className="mt-auto flex justify-between gap-1 pt-1 text-xs"><span>{labels[status]}</span><strong>{course.credits ?? '—'} cr</strong></span>
                  </button>;
                })}
              </div>
            </section>)}
          </div>
        </section>)}
      </div>
    </div>
    </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
