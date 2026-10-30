"use client";

import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { MdCheckCircle, MdLockOutline, MdSchedule, MdCancel, MdHelpOutline, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/malla';
import { CourseCard } from './course-card';
import { AcademicSummary } from './academic-summary';
import { recordSnapshot } from './academic-progress';
import { CourseDetail } from './course-detail';
import { MallaHelp } from './malla-help';
import { Switch } from '@/components/ui/switch';
import { catalog, useMallaPlanner } from './use-malla-planner';
import { belongsToMention, canTake } from './route-planner';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import './malla-motion.css';

const terms = [{ id: 1, label: 'Primer semestre' }, { id: 2, label: 'Segundo semestre' }] as const;
const control = 'min-h-11 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary';
const initialSemester = semesters.find(({ courses }) => courses.some(({ code }) => demoStudent.progress[code] === 'taking'))?.semester ?? 1;


export function MallaView() {
  const planner = useMallaPlanner();
  const { state, options } = planner;
  const [planning, setPlanning] = useState(false);
  const [editing, setEditing] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);
  const [help, setHelp] = useState(false);
  const [semester, setSemester] = useState(initialSemester);
  const visibleSemester = useRef(initialSemester);
  const [period, setPeriod] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const columns = useRef<(HTMLElement | null)[]>([]);
  const attachMap = useCallback((element: HTMLDivElement | null) => {
    mapRef.current = element;
    if (element) element.scrollLeft = (element.children[visibleSemester.current - 1] as HTMLElement)?.offsetLeft ?? 0;
  }, []);
  const recordPlanner = { ...planner, ...recordSnapshot(demoStudent, semesters, prerequisites) };
  const activePlanner = planning ? planner : { ...planner, state: { ...state, selected: [] }, options: { ...options, futureSelected: [] } };
  const list = catalog.filter(({ code }) => canTake(code, planner.planningState, prerequisites, semesters, options.startTerm));

  function goToSemester(number: number) {
    const column = columns.current[number - 1];
    const map = mapRef.current;
    if (!column || !map) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.scrollTo({ left: column.offsetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
    visibleSemester.current = number;
    setSemester(number);
  }
  function card(course: Course, compact = false) {
    return <CourseCard key={course.code} course={course} planner={activePlanner} planning={planning} readOnly={!planning && !editing} compact={compact} onDetail={setDetail} />;
  }

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'tween', duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
    <div className="malla-surface space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-uct-base-text">Mi malla</h1>
          <p className="text-sm text-uct-text-secondary mt-1">Ingeniería Civil Informática</p>
        </div>
        <button type="button" onClick={() => setHelp(true)} aria-label="Cómo funciona la malla" className="size-11 shrink-0 grid place-items-center rounded-xl bg-uct-primary-light text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"><MdHelpOutline aria-hidden className="size-6" /></button>
      </header>

      {!planner.ready ? <div role="status" className="space-y-3 rounded-xl bg-uct-card p-5 shadow-sm"><p className="text-sm text-uct-text-secondary">Cargando avance curricular...</p><div className="h-4 w-2/3 rounded-lg bg-uct-border motion-safe:animate-pulse" /><div className="h-20 rounded-lg bg-uct-border motion-safe:animate-pulse" /></div> : <>
        <nav aria-label="Secciones de la malla" className="relative isolate grid max-w-lg grid-cols-2 rounded-2xl bg-uct-card p-1 border border-uct-border">
          <div aria-hidden="true" className="pointer-events-none absolute inset-1 -z-10">
            <div className={cn('h-full w-1/2 rounded-xl bg-uct-primary motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out', planning && 'translate-x-full')} />
          </div>
          {['Mi malla', 'Planificar'].map((label, index) => <button key={label} type="button" aria-pressed={planning === Boolean(index)} onClick={() => { setPlanning(Boolean(index)); setDetail(null); }} className={cn(control, planning === Boolean(index) ? 'text-primary-foreground' : 'text-uct-text-secondary hover:text-uct-base-text')}>{label}</button>)}
        </nav>

        {!planning && <AcademicSummary planner={recordPlanner} />}

        <AnimatePresence initial={false}>
        {planning && <motion.section initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="space-y-4" aria-label="Opciones de planificación">
          <div className="grid max-w-lg grid-cols-2 gap-2" role="group" aria-label="Semestre a planificar">
            {terms.map((term) => <button key={term.id} type="button" aria-pressed={options.startTerm === term.id} onClick={() => { if (options.startTerm !== term.id) planner.changePeriod(options.startYear, term.id); setDetail(null); }} className={cn(control, 'py-3', options.startTerm === term.id ? 'bg-uct-primary text-primary-foreground' : 'bg-uct-card text-uct-text-secondary border border-uct-border')}>{term.label}</button>)}
          </div>
          <p className="text-sm text-uct-text-secondary"><strong className="tabular-nums text-uct-base-text">{state.selected.length} seleccionados · {planner.total.total}/30 créditos</strong>{planner.total.partial ? ' conocidos · total parcial' : ''}</p>
        </motion.section>}
        </AnimatePresence>

        <div role="status" aria-live="polite" className={!planner.feedback ? 'contents' : undefined}>
          {(planning || editing) && planner.feedback && <p key={planner.feedback} className="malla-feedback text-sm leading-relaxed text-uct-text-secondary">{planner.feedback}</p>}
        </div>

        <AnimatePresence initial={false} mode="wait">
        <motion.section key={planning ? 'planning' : 'map'} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} aria-labelledby="malla-stage-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="malla-stage-title" className="font-heading text-lg font-bold">{planning ? `Ramos disponibles (${list.length})` : 'Asignaturas'}</h2>
            {!planning && <label htmlFor="malla-editing" className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
              Habilitar edición
              <Switch id="malla-editing" checked={editing} onCheckedChange={(checked) => { setEditing(checked); setDetail(null); }} className="motion-reduce:transition-none [&_[data-slot=switch-thumb]]:motion-reduce:transition-none" />
            </label>}
          </div>
          {!planning && editing && <p className="text-sm text-uct-text-secondary">Toca para simular aprobaciones. Tu expediente no cambia.</p>}
          {planning && list.length > 0 && <p className="text-sm text-uct-text-secondary">Toca un ramo para seleccionarlo.</p>}
          {!planning ? <>
            <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-uct-text-secondary" aria-label="Leyenda de estados"><span className="flex items-center gap-1 text-uct-malla-aprobado-text"><MdCheckCircle aria-hidden className="size-4" />Aprobado</span><span className="flex items-center gap-1 text-uct-malla-curso-text"><MdSchedule aria-hidden className="size-4" />En curso</span><span className="flex items-center gap-1"><MdCancel aria-hidden className="size-4 text-uct-danger-text" />Reprobado</span><span className="flex items-center gap-1 text-uct-malla-disponible-text"><MdSchedule aria-hidden className="size-4" />Disponible</span><span className="flex items-center gap-1"><MdLockOutline aria-hidden className="size-4" />Requisito pendiente</span></div>
            <div className="flex items-center justify-between gap-2">
              <button type="button" disabled={semester === 1} onClick={() => goToSemester(semester - 1)} aria-label="Semestre anterior" className="size-11 shrink-0 rounded-xl bg-uct-card border border-uct-border grid place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdChevronLeft aria-hidden className="size-6" /></button>
              <label className="flex items-center gap-2 text-sm font-semibold">Semestre
                <select aria-label="Ir al semestre" value={semester} onChange={(event) => goToSemester(Number(event.target.value))} className="h-11 rounded-xl bg-uct-card border border-uct-border px-3 focus-visible:outline-2 focus-visible:outline-uct-primary">{semesters.map((block) => <option key={block.semester} value={block.semester}>{block.semester}</option>)}</select>
              </label>
              <button type="button" disabled={semester === semesters.length} onClick={() => goToSemester(semester + 1)} aria-label="Semestre siguiente" className="size-11 shrink-0 rounded-xl bg-uct-card border border-uct-border grid place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdChevronRight aria-hidden className="size-6" /></button>
            </div>
            <div ref={attachMap} tabIndex={0} role="region" aria-label="Malla completa por semestres" onScroll={() => {
              const map = mapRef.current;
              if (!map) return;
              const maxScroll = map.scrollWidth - map.clientWidth;
              const closest = columns.current.reduce((best, column, index) => {
                if (!column) return best;
                const distance = Math.abs(Math.min(column.offsetLeft, maxScroll) - map.scrollLeft);
                return distance <= best.distance ? { index, distance } : best;
              }, { index: 0, distance: Infinity });
              visibleSemester.current = closest.index + 1;
              setSemester(closest.index + 1);
            }} className="relative flex gap-2 sm:gap-3 overflow-x-auto snap-x snap-mandatory pb-4 focus-visible:outline-2 focus-visible:outline-uct-primary [scrollbar-color:var(--uct-text-secondary)_var(--uct-bg)]">
              {semesters.map((block, index) => <section key={block.semester} ref={(element) => { columns.current[index] = element; }} aria-label={`Semestre ${block.semester}`} className="w-[calc(100%-2rem)] max-w-lg shrink-0 snap-start space-y-3"><h3 className="font-heading text-base font-bold">Semestre {block.semester}</h3><div className="grid grid-cols-2 items-stretch gap-2 sm:gap-3">{block.courses.filter(({ code }) => belongsToMention(code, state, prerequisites)).map((course) => card(course, true))}</div></section>)}
            </div>
          </> : <div className="space-y-5">
            {semesters.map((block) => {
              const available = block.courses.filter((course) => list.includes(course));
              return available.length > 0 && <section key={block.semester} className="space-y-3" aria-label={`Semestre ${block.semester} de la malla`}>
                <h3 className="font-heading text-base font-semibold">Semestre {block.semester}</h3>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">{available.map((course) => card(course, true))}</div>
              </section>;
            })}
            {!list.length && <p className="rounded-xl bg-uct-card p-5 text-sm leading-relaxed text-uct-text-secondary">Sin ramos disponibles. Prueba el otro semestre.</p>}
          </div>}
        </motion.section>
        </AnimatePresence>

        <AnimatePresence initial={false}>
        {planning && <motion.section initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="space-y-3 border-t border-uct-border pt-5" aria-label="Guardar planificación">
          <label className="block text-sm font-semibold">Nombre del plan
            <input value={period ?? state.period} onChange={(event) => setPeriod(event.target.value)} maxLength={80} className="block w-full mt-2 h-11 px-3 rounded-xl border border-uct-border bg-uct-card text-sm font-normal focus-visible:outline-2 focus-visible:outline-uct-primary" />
          </label>
          <button type="button" onClick={() => planner.savePlan(period ?? state.period)} disabled={!state.selected.length} className={cn(control, 'w-full bg-uct-primary text-primary-foreground hover:opacity-90 disabled:opacity-50')}>Guardar planificación</button>
          {state.savedPlan && <p key={state.savedPlan.savedAt} className="malla-feedback text-xs text-uct-text-secondary">Guardado · {new Date(state.savedPlan.savedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}</p>}
          <p className="text-xs leading-relaxed text-uct-text-secondary">Solo en este navegador. No inscribe ramos.</p>
        </motion.section>}
        </AnimatePresence>
      </>}

      {detail && <CourseDetail key={detail.code} course={detail} planner={activePlanner} planning={planning} readOnly={!planning && !editing} explore={false} onClose={() => setDetail(null)} />}
      <MallaHelp open={help} onOpenChange={setHelp} ready={planner.ready} />
    </div>
    </MotionConfig>
  );
}
