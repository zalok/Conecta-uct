"use client";

import { useCallback, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { MdChevronLeft, MdChevronRight, MdHelpOutline } from 'react-icons/md';
import { ShareSpeedDial } from '@/components/app/share-speed-dial';
import { isReducedMotionActive } from '@/components/theme-provider';
import type { Course } from '@/types/malla';
import { CourseCard } from './course-card';

import { AcademicSummary } from './academic-summary';

import { CourseDetail } from './course-detail';
import { renderMallaToPngFile } from './export-malla-image';
import { MallaHelp } from './malla-help';
import type { MallaData } from './malla-data';
import { courseRelations } from './next-semester';
import { AnnualAvailability } from './next-semester-controls';
import './malla-motion.css';
import './malla-carousel.css';

const semesterLabel = (number: number) => `Semestre ${number}`;
const semesterArrowClass = 'grid size-11 shrink-0 place-items-center rounded-xl border border-uct-border bg-uct-card text-uct-base-text hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-uct-primary aria-disabled:opacity-50 aria-disabled:hover:bg-uct-card';

function semesterScrollLeft(map: HTMLDivElement, number: number) {
  const column = map.querySelector<HTMLElement>(`[data-semester-column="${number}"]`);
  const firstColumn = map.querySelector<HTMLElement>('[data-semester-column]');
  return column && firstColumn ? column.offsetLeft - firstColumn.offsetLeft : undefined;
}

export function MallaView({ planner }: { planner: MallaData }) {
  const { semesters } = planner;
  const maxCourses = Math.max(1, ...semesters.map(({ courses }) => courses.length));
  const carouselStyle = {
    '--malla-semesters': Math.max(1, semesters.length),
    '--malla-mobile-rows': Math.ceil(maxCourses / 2),
    '--malla-wide-rows': maxCourses,
  } as CSSProperties;
  const initialSemester = semesters.find(({ courses }) => courses.some(({ code }) => planner.state.progress[code] === 'taking'))?.semester ?? 1;
  const [focused, setFocused] = useState<Course | null>(null);
  const [detail, setDetail] = useState<{ course: Course; pendingCodes?: string[] } | null>(null);
  const [help, setHelp] = useState(false);
  const [semester, setSemester] = useState(initialSemester);
  const [focusAnnouncement, setFocusAnnouncement] = useState('');
  const mapRef = useRef<HTMLDivElement>(null);
  const scrollSettleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pan = useRef<{ pointerId: number; x: number; left: number } | null>(null);
  const suppressPanClick = useRef(false);
  const openDetail = useCallback((course: Course, pendingCodes?: string[]) => setDetail({ course, pendingCodes }), []);

  const attachMap = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    mapRef.current = element;
    let previousWidth: number | undefined;
    const restorePosition = () => {
      if (element.clientWidth === previousWidth) return;
      previousWidth = element.clientWidth;
      if (element.scrollWidth <= element.clientWidth) return;
      const left = semesterScrollLeft(element, Number(element.dataset.semester)) ?? 0;
      element.scrollTo({ left, behavior: 'instant' });
    };
    restorePosition();
    const observer = new ResizeObserver(restorePosition);
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(scrollSettleTimer.current);
      scrollSettleTimer.current = undefined;
      mapRef.current = null;
    };
  }, []);
  const relations = useMemo(() => focused ? courseRelations(focused.code, planner.state, planner.options, semesters, planner.requirements) : [], [focused, planner, semesters]);

  function syncVisibleSemester(map: HTMLDivElement) {
    const maxScroll = map.scrollWidth - map.clientWidth;
    if (maxScroll <= 0) return;
    // Los últimos semestres pueden compartir la misma posición al caber juntos en pantalla.
    const selectedLeft = semesterScrollLeft(map, Number(map.dataset.semester));
    if (selectedLeft !== undefined && Math.abs(Math.min(selectedLeft, maxScroll) - map.scrollLeft) <= 2) return;
    const columns = Array.from(map.querySelectorAll<HTMLElement>('[data-semester-column]'));
    const firstLeft = columns[0]?.offsetLeft ?? 0;
    const closest = columns.reduce((best, column) => {
      const distance = Math.abs(column.offsetLeft - firstLeft - map.scrollLeft);
      return distance <= best.distance ? { number: Number(column.dataset.semesterColumn), distance } : best;
    }, { number: initialSemester, distance: Infinity });
    setSemester(closest.number);
  }

  function syncWhenScrollSettles(map: HTMLDivElement) {
    clearTimeout(scrollSettleTimer.current);
    scrollSettleTimer.current = setTimeout(() => {
      scrollSettleTimer.current = undefined;
      syncVisibleSemester(map);
    }, 150);
  }

  function goToSemester(number: number, behavior: ScrollBehavior = isReducedMotionActive() ? 'instant' : 'smooth') {
    const map = mapRef.current;
    if (!map) return;
    const left = semesterScrollLeft(map, number);
    if (left === undefined) return;
    if (behavior === 'smooth') syncWhenScrollSettles(map);
    map.scrollTo({ left, behavior });
    setSemester(number);
  }

  function selectCourse(course: Course) {
    const count = courseRelations(course.code, planner.state, planner.options, semesters, planner.requirements).length;
    setFocused(course);
    setFocusAnnouncement(count > 0
      ? `${course.name} seleccionado: habilita ${count} ${count === 1 ? 'ramo' : 'ramos'}.`
      : `${course.name} seleccionado: no tiene ramos dependientes.`);
  }

  function closeDetail(selectedCode?: string) {
    setDetail(null);
    if (!selectedCode) return;
    const course = planner.effectiveCatalog.find(({ code }) => code === selectedCode);
    const card = mapRef.current?.querySelector<HTMLButtonElement>(`[data-course-code="${CSS.escape(selectedCode)}"]`);
    const column = card?.closest<HTMLElement>('[data-semester-column]');
    if (!course || !card || !column) return;
    selectCourse(course);
    requestAnimationFrame(() => {
      if (!card.isConnected) return;
      goToSemester(Number(column.dataset.semesterColumn), 'instant');
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'center', inline: 'nearest', behavior: isReducedMotionActive() ? 'instant' : 'smooth' });
    });
  }

  function startPan(event: PointerEvent<HTMLDivElement>) {
    suppressPanClick.current = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const map = event.currentTarget;
    if (!window.matchMedia('(min-width: 48rem)').matches || map.scrollWidth <= map.clientWidth) return;
    const { left, top } = map.getBoundingClientRect();
    if (event.clientX - left >= map.clientWidth || event.clientY - top >= map.clientHeight) return;
    pan.current = { pointerId: event.pointerId, x: event.clientX, left: map.scrollLeft };
    // CourseCard conserva su captura mientras el gesto pueda ser un toque o una pulsación larga.
    if (event.target instanceof Element && !event.target.closest('button')) map.setPointerCapture(event.pointerId);
  }

  function movePan(event: PointerEvent<HTMLDivElement>) {
    const start = pan.current;
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const map = event.currentTarget;
    if (!suppressPanClick.current) {
      if (Math.abs(dx) <= 8) return;
      suppressPanClick.current = true;
      map.dataset.dragging = '';
      map.setPointerCapture(event.pointerId);
    }
    map.scrollTo({ left: start.left - dx, behavior: 'instant' });
  }

  function stopPan(event: PointerEvent<HTMLDivElement>) {
    if (pan.current?.pointerId !== event.pointerId) return;
    pan.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  return <><div className="malla-surface space-y-5">
    <header className="flex items-start justify-between gap-3">
      <div><h1 className="font-heading text-2xl font-bold text-uct-base-text">Mi malla</h1><p className="mt-1 text-sm text-uct-text-secondary">Ingeniería Civil Informática</p></div>
      <button data-tour="malla-help" type="button" onClick={() => setHelp(true)} aria-label="Cómo funciona la malla" className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"><MdHelpOutline aria-hidden className="size-6" /></button>
    </header>
      <AcademicSummary planner={planner} />
      <section aria-label="Asignaturas" className="@container/malla space-y-3">
        <p role="status" aria-live="polite" className="sr-only">
          {focusAnnouncement}
        </p>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-bold sm:text-lg">Asignaturas</h2>
          <div data-tour="malla-semester" role="group" aria-label="Navegación por semestre" className="malla-semester-nav flex max-w-full min-w-0 items-center gap-1 sm:gap-2">
            <button type="button" aria-label="Semestre anterior" aria-disabled={semester === 1} onClick={() => goToSemester(semester - 1)} className={semesterArrowClass}>
              <MdChevronLeft aria-hidden className="size-6" />
            </button>
            <select aria-label="Ir a un semestre" value={semester} onChange={(event) => goToSemester(Number(event.target.value))} className="h-11 min-w-0 rounded-xl border border-uct-control-border bg-uct-card px-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary sm:px-3 sm:text-sm">
              {semesters.map((block) => <option key={block.semester} value={block.semester}>Semestre {block.semester}</option>)}
            </select>
            <button type="button" aria-label="Semestre siguiente" aria-disabled={semester === semesters.length} onClick={() => goToSemester(semester + 1)} className={semesterArrowClass}>
              <MdChevronRight aria-hidden className="size-6" />
            </button>
          </div>
        </div>
        <div data-tour="malla-courses" ref={attachMap} style={carouselStyle} data-semester={semester} tabIndex={0} role="region" aria-label="Malla por semestres"
          onPointerDown={startPan} onPointerMove={movePan} onPointerUp={stopPan} onPointerCancel={stopPan}
          onLostPointerCapture={(event) => { if (event.target === event.currentTarget) stopPan(event); }}
          onClickCapture={(event) => { if (event.detail !== 0 && suppressPanClick.current) event.stopPropagation(); }}
          onScroll={({ currentTarget }) => {
            // Al animar, el selector conserva el destino hasta que termina el desplazamiento.
            if (scrollSettleTimer.current !== undefined) syncWhenScrollSettles(currentTarget);
            else syncVisibleSemester(currentTarget);
          }} className="malla-scroll relative grid snap-x snap-proximity gap-2 overflow-x-auto px-1.5 scroll-px-1.5 pb-4 pt-1 focus-visible:outline-2 focus-visible:outline-uct-primary sm:gap-3 [scrollbar-color:var(--uct-text-secondary)_var(--uct-bg)]">
          {semesters.map((block) => <section key={block.semester} data-semester-column={block.semester} aria-label={semesterLabel(block.semester)} className="malla-semester grid min-w-0 snap-start">
            <h3 className="font-heading text-base font-bold">{semesterLabel(block.semester)}</h3>
            <div className="malla-semester-courses grid grid-cols-2 gap-x-2 sm:gap-x-3">
              {block.courses.map((course) => {
                const selected = focused?.code === course.code;
                const relation = relations.find(({ code }) => code === course.code);
                return <CourseCard key={course.code} course={course} planner={planner} onDetail={openDetail} desktopDetail focused={selected} relation={relation} dimmed={Boolean(focused && !selected && !relation)} onFocus={(next) => {
                  const isUnselecting = focused?.code === next.code;
                  if (isUnselecting) {
                    setFocused(null);
                    setFocusAnnouncement(`Selección quitada en ${next.name}.`);
                  } else {
                    selectCourse(next);
                  }
                }} />;
              })}
            </div>
          </section>)}
          {/* En teléfono el último semestre también se alinea al inicio. */}
          <div aria-hidden className="malla-scroll-spacer" />
        </div>
      </section>
      <AnnualAvailability planner={planner} onDetail={openDetail} />

    {detail && <CourseDetail key={detail.course.code} course={detail.course} planner={planner} pendingCodes={detail.pendingCodes} onClose={closeDetail} />}
    <MallaHelp open={help} onOpenChange={setHelp} planner={planner} />
  </div>
    <ShareSpeedDial
      label="Compartir malla curricular"
      filename="malla-curricular-uct.png"
      renderImage={() => renderMallaToPngFile(planner, 'malla-curricular-uct.png')}
    />
  </>;
}
