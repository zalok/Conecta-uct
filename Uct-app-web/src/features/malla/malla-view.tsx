"use client";

import { useCallback, useMemo, useRef, useState } from 'react';
import { MdChevronLeft, MdChevronRight, MdHelpOutline } from 'react-icons/md';
import { ShareSpeedDial } from '@/components/app/share-speed-dial';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import type { Course, Requirements } from '@/types/malla';
import { CourseCard } from './course-card';

import { AcademicSummary } from './academic-summary';

import { CourseDetail } from './course-detail';
import { renderMallaToPngBlob } from './export-malla-image';
import { MallaHelp } from './malla-help';
import { getMallaData } from './malla-data';
import { belongsToMention } from './route-planner';
import { courseRelations, prerequisiteCodes } from './next-semester';
import { AnnualAvailability } from './next-semester-controls';
import './malla-motion.css';

const semesterLabel = (number: number) => `Año ${Math.ceil(number / 2)} · Semestre ${number}`;
const initialSemester = semesters.find(({ courses }) => courses.some(({ code }) => demoStudent.progress[code] === 'taking'))?.semester ?? 1;
const semesterArrowClass = 'grid size-11 shrink-0 place-items-center rounded-xl border border-uct-border bg-uct-card text-uct-base-text hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-uct-primary aria-disabled:opacity-50 aria-disabled:hover:bg-uct-card';

function semesterScrollLeft(column: HTMLElement) {
  const firstColumn = column.parentElement?.firstElementChild as HTMLElement | null;
  return column.offsetLeft - (firstColumn?.offsetLeft ?? 0);
}

export function MallaView({ requirements }: { requirements: Requirements | null }) {
  const planner = useMemo(() => getMallaData(undefined, undefined, requirements ?? undefined), [requirements]);
  const [focused, setFocused] = useState<Course | null>(null);
  const [detail, setDetail] = useState<Course | null>(null);
  const [help, setHelp] = useState(false);
  const [semester, setSemester] = useState(initialSemester);
  const mapRef = useRef<HTMLDivElement>(null);
  const scrollSettleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const columns = useRef<(HTMLElement | null)[]>([]);
  const attachMap = useCallback((element: HTMLDivElement | null) => {
    clearTimeout(scrollSettleTimer.current);
    scrollSettleTimer.current = undefined;
    mapRef.current = element;
    const initialColumn = element?.children[initialSemester - 1];
    if (element && initialColumn instanceof HTMLElement) element.scrollLeft = semesterScrollLeft(initialColumn);
  }, []);
  const relations = useMemo(() => focused ? courseRelations(focused.code, planner.state, planner.options, semesters, planner.requirements) : [], [focused, planner]);
  const required = useMemo(() => focused ? prerequisiteCodes(focused.code, planner.state, semesters, planner.requirements) : [], [focused, planner]);

  function syncVisibleSemester(map: HTMLDivElement) {
    const maxScroll = map.scrollWidth - map.clientWidth;
    const closest = columns.current.reduce((best, column, index) => {
      if (!column) return best;
      const distance = Math.abs(Math.min(semesterScrollLeft(column), maxScroll) - map.scrollLeft);
      return distance <= best.distance ? { index, distance } : best;
    }, { index: 0, distance: Infinity });
    setSemester(closest.index + 1);
  }

  function syncWhenScrollSettles(map: HTMLDivElement) {
    clearTimeout(scrollSettleTimer.current);
    scrollSettleTimer.current = setTimeout(() => {
      scrollSettleTimer.current = undefined;
      syncVisibleSemester(map);
    }, 150);
  }

  function goToSemester(number: number) {
    const column = columns.current[number - 1];
    const map = mapRef.current;
    if (!column || !map) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) syncWhenScrollSettles(map);
    map.scrollTo({ left: semesterScrollLeft(column), behavior: reducedMotion ? 'instant' : 'smooth' });
    setSemester(number);
  }
  return <><div className="malla-surface space-y-5">
    <header className="flex items-start justify-between gap-3">
      <div><h1 className="font-heading text-2xl font-bold text-uct-base-text">Mi malla</h1><p className="mt-1 text-sm text-uct-text-secondary">Ingeniería Civil Informática</p><p className="mt-1 text-xs text-uct-text-secondary">Notas ficticias · apruebas desde 4.0 · máximo 7.0</p></div>
      <button type="button" onClick={() => setHelp(true)} aria-label="Cómo funciona la malla" className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"><MdHelpOutline aria-hidden className="size-6" /></button>
    </header>
      {!requirements && <p role="status" className="text-sm text-uct-text-secondary">No pudimos cargar los prerrequisitos. Estás viendo datos de demostración.</p>}
      <AcademicSummary planner={planner} />
      <section aria-label="Asignaturas" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-bold sm:text-lg">Asignaturas</h2>
          <div role="group" aria-label="Navegación por semestre" className="flex max-w-full min-w-0 items-center gap-1 sm:gap-2">
            <button type="button" aria-label="Semestre anterior" aria-disabled={semester === 1} onClick={() => goToSemester(semester - 1)} className={semesterArrowClass}>
              <MdChevronLeft aria-hidden className="size-6" />
            </button>
            <select aria-label="Ir a un semestre" value={semester} onChange={(event) => goToSemester(Number(event.target.value))} className="h-11 min-w-0 rounded-xl border border-uct-border bg-uct-card px-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary sm:px-3 sm:text-sm">
              {semesters.map((block) => <option key={block.semester} value={block.semester}>Semestre {block.semester}</option>)}
            </select>
            <button type="button" aria-label="Semestre siguiente" aria-disabled={semester === semesters.length} onClick={() => goToSemester(semester + 1)} className={semesterArrowClass}>
              <MdChevronRight aria-hidden className="size-6" />
            </button>
          </div>
        </div>
        <div ref={attachMap} tabIndex={0} role="region" aria-label="Malla por semestres" onScroll={({ currentTarget }) => {
          // Al animar, el selector conserva el destino hasta que termina el desplazamiento.
          if (scrollSettleTimer.current !== undefined) syncWhenScrollSettles(currentTarget);
          else syncVisibleSemester(currentTarget);
        }} className="relative flex snap-x snap-mandatory gap-2 overflow-x-auto px-1.5 scroll-px-1.5 pb-4 pt-1 focus-visible:outline-2 focus-visible:outline-uct-primary sm:gap-3 [scrollbar-color:var(--uct-text-secondary)_var(--uct-bg)]">
          {semesters.map((block, index) => <section key={block.semester} ref={(element) => { columns.current[index] = element; }} aria-label={semesterLabel(block.semester)} className="w-[calc(100%-2rem)] max-w-lg shrink-0 snap-start space-y-3">
            <h3 className="font-heading text-base font-bold">{semesterLabel(block.semester)}</h3>
            <div className="grid grid-cols-2 items-stretch gap-2 sm:gap-3">{block.courses.filter(({ code }) => belongsToMention(code, planner.state, planner.requirements)).map((course) => <CourseCard key={course.code} course={course} planner={planner} onDetail={setDetail} focused={focused?.code === course.code} relation={relations.find(({ code }) => code === course.code)} prerequisite={required.includes(course.code)} dimmed={Boolean(focused && focused.code !== course.code && !required.includes(course.code) && !relations.some(({ code }) => code === course.code))} onFocus={(next) => setFocused((current) => current?.code === next.code ? null : next)} />)}</div>
          </section>)}
          {/* Deja que el último semestre se alinee al inicio incluso en pantallas anchas. */}
          <div aria-hidden className="w-[max(2rem,calc(100%-var(--container-lg)))] shrink-0" />
        </div>
      </section>
      <AnnualAvailability planner={planner} onDetail={setDetail} />

    {detail && <CourseDetail key={detail.code} course={detail} planner={planner} onClose={() => setDetail(null)} />}
    <MallaHelp open={help} onOpenChange={setHelp} />
  </div>
    <ShareSpeedDial
      label="Compartir malla curricular"
      title="Malla curricular · Ingeniería Civil Informática"
      filename="malla-curricular-uct.png"
      renderImage={() => renderMallaToPngBlob(planner)}
    />
  </>;
}
