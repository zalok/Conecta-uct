"use client";

import { useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { MdCheckCircle, MdLockOutline, MdSchedule, MdHelpOutline, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { semesters } from '@/mocks/malla.mock';
import { mentionLabels } from '@/mocks/malla-prerequisites.mock';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/malla';
import { CourseCard } from './course-card';
import { CourseDetail } from './course-detail';
import { MallaHelp } from './malla-help';
import { MallaDisclosure } from './malla-disclosure';
import { catalog, useMallaPlanner } from './use-malla-planner';
import { semesterCapacity } from './route-planner';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import './malla-motion.css';

type PlanningView = 'available' | 'selection' | 'route' | 'explore';
const views: { id: PlanningView; label: string }[] = [
  { id: 'available', label: 'Disponibles' }, { id: 'selection', label: 'Mi selección' },
  { id: 'route', label: 'Mi ruta' }, { id: 'explore', label: 'Explorar malla' },
];
const control = 'min-h-11 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary';

export function MallaView() {
  const planner = useMallaPlanner();
  const { state, options } = planner;
  const [planning, setPlanning] = useState(false);
  const [view, setView] = useState<PlanningView>('available');
  const [detail, setDetail] = useState<Course | null>(null);
  const [help, setHelp] = useState(false);
  const [semester, setSemester] = useState(1);
  const [period, setPeriod] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const columns = useRef<(HTMLElement | null)[]>([]);
  const approved = catalog.filter(({ code }) => state.progress[code] === 'approved').length;
  const taking = catalog.filter(({ code }) => state.progress[code] === 'taking').length;
  const failed = catalog.filter(({ code }) => state.progress[code] === 'failed').length;
  const capacity = semesterCapacity(state, prerequisites, semesters, options);
  const showMap = !planning || view === 'explore';
  const selected = [...state.selected, ...(options.futureSelected ?? [])];
  const list = view === 'selection' ? catalog.filter(({ code }) => selected.includes(code)) : planner.recommendations.map(({ code }) => catalog.find((course) => course.code === code)!);

  function goToSemester(number: number) {
    const column = columns.current[number - 1];
    const map = mapRef.current;
    if (!column || !map) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.scrollTo({ left: column.offsetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
    setSemester(number);
  }
  function card(course: Course, explore = false) {
    return <CourseCard key={course.code} course={course} planner={planner} planning={planning} explore={explore} onDetail={setDetail} />;
  }

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'tween', duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
    <div className="malla-surface space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-uct-base-text">Malla Curricular</h1>
          <p className="text-sm text-uct-text-secondary mt-1">Ingeniería Civil Informática</p>
        </div>
        <button type="button" onClick={() => setHelp(true)} aria-label="Cómo funciona la malla" className="size-11 shrink-0 grid place-items-center rounded-xl bg-uct-primary-light text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"><MdHelpOutline aria-hidden className="size-6" /></button>
      </header>

      {!planner.ready ? <div role="status" className="space-y-3 rounded-xl bg-uct-card p-5 shadow-sm"><p className="text-sm text-uct-text-secondary">Cargando avance curricular...</p><div className="h-4 w-2/3 rounded-lg bg-uct-border motion-safe:animate-pulse" /><div className="h-20 rounded-lg bg-uct-border motion-safe:animate-pulse" /></div> : <>
        <nav aria-label="Secciones de la malla" className="grid grid-cols-2 gap-1 rounded-xl bg-uct-card p-1 border border-uct-border">
          {['Mi malla', 'Planificar'].map((label, index) => <button key={label} type="button" aria-pressed={planning === Boolean(index)} onClick={() => setPlanning(Boolean(index))} className={cn(control, planning === Boolean(index) ? 'bg-uct-primary text-primary-foreground' : 'text-uct-text-secondary hover:bg-uct-primary/5')}>{label}</button>)}
        </nav>

        <div className="space-y-2">
          <p className="text-sm text-uct-text-secondary"><strong key={`approved-${approved}`} className="malla-feedback inline-block tabular-nums font-bold text-uct-base-text">{approved}</strong> aprobados · <strong key={`passed-${options.assumedPassed?.length ?? 0}`} className="malla-feedback inline-block tabular-nums font-bold text-uct-base-text">{options.assumedPassed?.length ?? 0}</strong> pasados en simulación</p>
          <MallaDisclosure title="Mi avance y mención" className="rounded-xl bg-uct-card border border-uct-border p-4">
            <div className="space-y-2 pt-2 text-uct-text-secondary">
              <p>{approved} aprobados · {taking} cursando · {failed} reprobados · {catalog.length - approved - taking - failed} pendientes</p>
              <p>Mención: {state.mention ? mentionLabels[state.mention] : 'Sin informar'}</p>
              <p>Expediente de demostración, cargado desde datos locales. El avance y la mención son de consulta.</p>
            </div>
          </MallaDisclosure>
        </div>

        <AnimatePresence initial={false}>
        {planning && <motion.section initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="space-y-4" aria-label="Opciones de planificación">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Vista de planificación">{views.map((item) => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)} className={cn(control, view === item.id ? 'bg-uct-primary-light text-uct-base-text ring-1 ring-uct-primary' : 'bg-uct-card text-uct-text-secondary border border-uct-border')}>{item.label}</button>)}</div>
          <MallaDisclosure title="Qué considera esta planificación" className="rounded-xl bg-uct-card border border-uct-border p-4">
            <div className="space-y-3 pt-3">
              <label className="block text-sm">Año de carrera
                <input key={options.startYear} type="number" defaultValue={options.startYear} min={1} max={30} step={1} onBlur={(event) => { planner.changePeriod(Number(event.target.value), options.startTerm); event.target.value = String(Number.isInteger(Number(event.target.value)) && Number(event.target.value) >= 1 && Number(event.target.value) <= 30 ? Number(event.target.value) : options.startYear); }} className="block mt-1 w-full h-11 rounded-xl bg-uct-bg border border-uct-border px-3 focus-visible:outline-2 focus-visible:outline-uct-primary" />
              </label>
              <label className="block text-sm">Semestre del año
                <select value={options.startTerm} onChange={(event) => planner.changePeriod(options.startYear, event.target.value === '2' ? 2 : 1)} className="block mt-1 w-full h-11 rounded-xl bg-uct-bg border border-uct-border px-3 focus-visible:outline-2 focus-visible:outline-uct-primary"><option value={1}>Primero · ramos impares</option><option value={2}>Segundo · ramos pares</option></select>
              </label>
              <p className="text-sm leading-relaxed text-uct-text-secondary">Máximo 30 créditos por semestre. La oferta se simula según semestres pares o impares. La ruta supone aprobar al final de cada período; los créditos desconocidos requieren revisión manual. No verifica horarios, cupos ni secciones, ni garantiza la ruta más corta.</p>
            </div>
          </MallaDisclosure>
          <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
            <p>Año {options.startYear} · Semestre {options.startTerm}<br /><strong key={planner.total.total} className="malla-feedback inline-block tabular-nums font-bold">{planner.total.total}/30 créditos</strong>{planner.total.partial ? ' conocidos · total parcial' : ''}</p>
            <button type="button" onClick={planner.suggest} className={cn(control, 'bg-uct-primary text-primary-foreground hover:opacity-90')}>Completar con sugeridos</button>
          </div>
          <p key={`${capacity.available}-${capacity.additional}`} className="malla-feedback text-xs text-uct-text-secondary">{capacity.available} ramos disponibles · Caben {capacity.additional} ramos adicionales con créditos conocidos.</p>
        </motion.section>}
        </AnimatePresence>

        <div role="status" aria-live="polite" className={!planner.feedback ? 'contents' : undefined}>
          {planner.feedback && <p key={planner.feedback} className="malla-feedback rounded-xl bg-uct-primary-light p-4 text-sm leading-relaxed text-uct-base-text">{planner.feedback}</p>}
        </div>

        <AnimatePresence initial={false} mode="wait">
        <motion.section key={planning ? view : 'map'} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} aria-labelledby="malla-stage-title" className="space-y-3">
          <h2 id="malla-stage-title" className="font-heading text-lg font-bold">{!planning ? 'Mi avance' : view === 'available' ? 'Ramos disponibles' : view === 'selection' ? 'Mi selección' : view === 'route' ? 'Mi ruta proyectada' : 'Explorar semestres'}</h2>
          <p className="text-sm leading-relaxed text-uct-text-secondary">{!planning ? 'Toca un ramo habilitado para considerarlo pasado. Mantén presionado o abre el detalle para ver sus requisitos.' : view === 'explore' ? 'Elige ramos para tu ruta futura. Primero selecciona las asignaturas que cumplen sus requisitos.' : view === 'route' ? 'El primer período usa tu selección. Los siguientes priorizan tus elecciones futuras y sugieren otros ramos habilitados.' : 'Toca para agregar o quitar un ramo. Seleccionar no modifica tu expediente.'}</p>
          {showMap ? <>
            <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-uct-text-secondary" aria-label="Leyenda de estados"><span className="flex items-center gap-1"><MdCheckCircle aria-hidden className="size-4" />Aprobado o simulado</span><span className="flex items-center gap-1"><MdSchedule aria-hidden className="size-4" />Cursando o planificado</span><span className="flex items-center gap-1"><MdLockOutline aria-hidden className="size-4" />Requisito pendiente</span></div>
            <div className="flex items-center justify-between gap-2">
              <button type="button" disabled={semester === 1} onClick={() => goToSemester(semester - 1)} aria-label="Semestre anterior" className="size-11 shrink-0 rounded-xl bg-uct-card border border-uct-border grid place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdChevronLeft aria-hidden className="size-6" /></button>
              <label className="flex items-center gap-2 text-sm font-semibold">Semestre
                <select aria-label="Ir al semestre" value={semester} onChange={(event) => goToSemester(Number(event.target.value))} className="h-11 rounded-xl bg-uct-card border border-uct-border px-3 focus-visible:outline-2 focus-visible:outline-uct-primary">{semesters.map((block) => <option key={block.semester} value={block.semester}>{block.semester}</option>)}</select>
              </label>
              <button type="button" disabled={semester === semesters.length} onClick={() => goToSemester(semester + 1)} aria-label="Semestre siguiente" className="size-11 shrink-0 rounded-xl bg-uct-card border border-uct-border grid place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdChevronRight aria-hidden className="size-6" /></button>
            </div>
            <div ref={mapRef} tabIndex={0} role="region" aria-label="Malla completa por semestres" onScroll={() => {
              const map = mapRef.current;
              if (!map) return;
              const maxScroll = map.scrollWidth - map.clientWidth;
              const closest = columns.current.reduce((best, column, index) => {
                if (!column) return best;
                const distance = Math.abs(Math.min(column.offsetLeft, maxScroll) - map.scrollLeft);
                return distance <= best.distance ? { index, distance } : best;
              }, { index: 0, distance: Infinity });
              setSemester(closest.index + 1);
            }} className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 focus-visible:outline-2 focus-visible:outline-uct-primary [scrollbar-color:var(--uct-text-secondary)_var(--uct-bg)]">
              {semesters.map((block, index) => <section key={block.semester} ref={(element) => { columns.current[index] = element; }} aria-label={`Semestre ${block.semester}`} className="w-60 max-w-full shrink-0 snap-start space-y-3"><h3 className="font-heading text-base font-bold">Semestre {block.semester}</h3>{block.courses.map((course) => card(course, planning))}</section>)}
            </div>
          </> : view === 'route' ? <div className="space-y-4">
            {planner.route.periods.map((item, index) => <section key={`${item.year}-${item.term}`} className="rounded-xl bg-uct-card p-5 shadow-sm space-y-3"><h3 className="font-heading font-bold text-base">Año {item.year} · Semestre {item.term}</h3><p key={item.credits} className="malla-feedback text-xs text-uct-text-secondary tabular-nums">{item.credits}/30 créditos · {index === 0 ? 'Tu selección' : 'Proyección hipotética'}</p>{item.codes.length ? <ul className="divide-y divide-uct-border">{item.codes.map((code) => <li key={code}><button type="button" onClick={() => setDetail(catalog.find((course) => course.code === code)!)} className="w-full min-h-11 text-left py-3 text-sm hover:text-uct-primary focus-visible:outline-2 focus-visible:outline-uct-primary">{catalog.find((course) => course.code === code)?.name}<span className="block text-xs text-uct-text-secondary">{code}{options.futureSelected?.includes(code) ? ' · Elección futura' : ''}</span></button></li>)}</ul> : <p className="text-sm text-uct-text-secondary">Sin ramos proyectados para este período.</p>}</section>)}
            <p className="text-sm text-uct-text-secondary">{planner.route.complete ? 'La proyección cubre todos los ramos de tu mención.' : `Ruta parcial: ${planner.route.remaining.length} ramos requieren revisión de créditos, requisitos o avance.`}</p>
            {planner.route.remaining.length > 0 && <MallaDisclosure title="Ver ramos pendientes de proyectar"><ul>{planner.route.remaining.map((code) => <li key={code}><button type="button" onClick={() => setDetail(catalog.find((course) => course.code === code)!)} className="min-h-11 text-left focus-visible:outline-2 focus-visible:outline-uct-primary">{code} · {catalog.find((course) => course.code === code)?.name}</button></li>)}</ul></MallaDisclosure>}
          </div> : <div className="relative space-y-3"><AnimatePresence initial={false} mode="popLayout">
            {list.length ? list.map((course) => card(course)) : <motion.div key="empty" initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="rounded-xl bg-uct-card p-5 shadow-sm space-y-3"><p className="text-sm text-uct-text-secondary">{view === 'selection' ? 'Aún no elegiste ramos. Revisa los disponibles para agregar asignaturas.' : 'No hay ramos habilitados para este semestre. Revisa los requisitos y la oferta del período.'}</p><button type="button" onClick={() => setView(view === 'selection' ? 'available' : 'explore')} className={cn(control, 'bg-uct-primary-light text-uct-base-text')}>{view === 'selection' ? 'Ver disponibles' : 'Explorar malla'}</button></motion.div>}
          </AnimatePresence></div>}
        </motion.section>
        </AnimatePresence>

        <AnimatePresence initial={false}>
        {planning && <motion.section initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="space-y-3 border-t border-uct-border pt-5" aria-label="Guardar planificación">
          <label className="block text-sm font-semibold">Nombre del período
            <input value={period ?? state.period} onChange={(event) => setPeriod(event.target.value)} maxLength={80} className="block w-full mt-2 h-11 px-3 rounded-xl border border-uct-border bg-uct-card text-sm font-normal focus-visible:outline-2 focus-visible:outline-uct-primary" />
          </label>
          <button type="button" onClick={() => planner.savePlan(period ?? state.period)} disabled={!selected.length} className={cn(control, 'w-full bg-uct-primary text-primary-foreground hover:opacity-90 disabled:opacity-50')}>Guardar planificación</button>
          {state.savedPlan && <p key={state.savedPlan.savedAt} className="malla-feedback text-xs text-uct-text-secondary">Último guardado: {state.savedPlan.period} · {new Date(state.savedPlan.savedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })} · {state.savedPlan.selected.length + (state.savedPlan.futureSelected?.length ?? 0)} ramos.</p>}
          <p className="text-xs leading-relaxed text-uct-text-secondary">Simulación local. Se guarda en este navegador y no inscribe ramos en la universidad.</p>
        </motion.section>}
        </AnimatePresence>
      </>}

      {detail && <CourseDetail key={detail.code} course={detail} planner={planner} planning={planning} explore={view === 'explore' || view === 'route'} onClose={() => setDetail(null)} />}
      <MallaHelp open={help} onOpenChange={setHelp} ready={planner.ready} />
    </div>
    </MotionConfig>
  );
}
