"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  MdChevronLeft,
  MdChevronRight,
  MdEventNote,
  MdToday,
} from 'react-icons/md';
import { useSession } from '@/components/app/session-provider';
import { ShareSpeedDial } from '@/components/app/share-speed-dial';
import { Chip } from '@/components/ui/chip';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppointments } from '@/hooks/use-appointments';
import { formatSantiagoDateTime } from '@/lib/date-format';
import type { SolicitudAtencion } from '@/types/atencion';
import type { WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import { AppointmentDetailDialog } from './components/appointment-detail-dialog';
import { ClassDetailDialog } from './components/class-detail-dialog';
import { WeeklyCalendarGrid } from './components/weekly-calendar-grid';
import { renderScheduleToPngFile } from './export-schedule-image';
import {
  addDaysToIso,
  calendarVisibleAppointments,
  formatWeekRangeLabel,
  getSantiagoClockKey,
  getWeekStartIso,
  parseSantiagoClockKey,
  scheduleHourBounds,
  subscribeSantiagoClock,
  visibleWeekdays,
  weekOffsetForIsoDate,
} from './schedule';

const EMPTY_WEEKLY_SCHEDULE: WeeklySchedule = {
  academicYear: 2026,
  semester: 1,
  mention: '0',
  module: '0',
  provisional: false,
  timeZone: 'America/Santiago',
  classes: [],
};

export function HorariosView() {
  const { academics, syncedAt } = useSession();
  const { solicitudes, hasLoaded } = useAppointments();
  const [registration, setRegistration] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [weekAnnouncement, setWeekAnnouncement] = useState('');
  const [selectedClass, setSelectedClass] = useState<WeeklyScheduleClass | null>(null);
  const [selectedAppointment, setSelectedAppointment] =
    useState<SolicitudAtencion | null>(null);
  const prevWeekBtnRef = useRef<HTMLButtonElement>(null);

  const clockKey = useSyncExternalStore(
    subscribeSantiagoClock,
    getSantiagoClockKey,
    () => null
  );
  const clock = parseSantiagoClockKey(clockKey);

  const program =
    academics.programs.find((item) => item.registration === registration) ??
    academics.programs[0];
  const schedule = program?.schedule;

  const calendarAppointments = useMemo(
    () => calendarVisibleAppointments(solicitudes),
    [solicitudes]
  );

  const weekStartIso = clock ? getWeekStartIso(clock.isoDate, weekOffset) : '';
  const effectiveSchedule = schedule ?? EMPTY_WEEKLY_SCHEDULE;
  const sundayIso = weekStartIso ? addDaysToIso(weekStartIso, 6) : '';
  const hasSundayAppt =
    Boolean(sundayIso) && calendarAppointments.some((a) => a.fechaIso === sundayIso);
  const lastDayVal =
    visibleWeekdays(effectiveSchedule, hasSundayAppt).at(-1)?.value ?? 6;
  const weekRangeLabel = formatWeekRangeLabel(weekStartIso, lastDayVal);

  function navigateWeek(nextOffset: number, restoreFocus = false) {
    setWeekOffset(nextOffset);
    if (clock) {
      const nextStartIso = getWeekStartIso(clock.isoDate, nextOffset);
      const nextSundayIso = addDaysToIso(nextStartIso, 6);
      const nextHasSundayAppt = calendarAppointments.some(
        (a) => a.fechaIso === nextSundayIso
      );
      const nextLastDayVal =
        visibleWeekdays(effectiveSchedule, nextHasSundayAppt).at(-1)?.value ?? 6;
      const nextRangeLabel = formatWeekRangeLabel(nextStartIso, nextLastDayVal);
      setWeekAnnouncement(`Semana mostrada: ${nextRangeLabel}.`);
    }
    if (restoreFocus) {
      window.requestAnimationFrame(() => prevWeekBtnRef.current?.focus());
    }
  }

  const nextOutOfWeekAppointment = useMemo(() => {
    if (!weekStartIso || !clock) return null;
    const weekEndIso = addDaysToIso(weekStartIso, 6);
    const activeOutside = calendarAppointments
      .filter(
        (app) =>
          app.estado !== 'Realizada' &&
          app.fechaIso &&
          (app.fechaIso < weekStartIso || app.fechaIso > weekEndIso)
      )
      .sort((a, b) =>
        (a.startsAtIso ?? a.fechaIso ?? '').localeCompare(
          b.startsAtIso ?? b.fechaIso ?? ''
        )
      );
    return (
      activeOutside.find((app) => (app.fechaIso ?? '') >= clock.isoDate) ??
      activeOutside[0] ??
      null
    );
  }, [calendarAppointments, clock, weekStartIso]);

  const selectedTeacher = selectedClass
    ? program?.grades
        ?.find((grade) => grade.code === selectedClass.courseCode)
        ?.sections?.find(
          (sec) => !selectedClass.section || sec.section === selectedClass.section
        )
        ?.teachers?.[0]?.name ??
      program?.grades?.find((grade) => grade.code === selectedClass.courseCode)
        ?.sections?.[0]?.teachers?.[0]?.name
    : undefined;

  const hasCalendarContent =
    Boolean(schedule && schedule.classes.length > 0) ||
    calendarAppointments.length > 0;
  const isCalendarLoading = !clock || !hasLoaded;
  const skeletonHourCount =
    schedule && schedule.classes.length > 0
      ? Math.max(
          6,
          Math.min(
            12,
            scheduleHourBounds(schedule).endHour -
              scheduleHourBounds(schedule).startHour
          )
        )
      : 8;

  return (
    <div className="space-y-4">
      <p role="status" aria-live="polite" className="sr-only">
        {weekAnnouncement}
      </p>
      {/* Cabecera unificada y asertiva */}
      <header className="flex flex-col gap-1.5 md:flex-row md:items-end md:justify-between md:gap-4">
        <div className="flex items-center gap-2">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-uct-base-text">
            Horario
          </h1>
          {schedule?.provisional && (
            <Chip variant="gold" className="text-xs">
              Provisional
            </Chip>
          )}
        </div>

        {academics.programs.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-uct-text-secondary md:justify-end">
            <label htmlFor="schedule-program" className="sr-only">
              Carrera
            </label>
            <select
              id="schedule-program"
              value={program?.registration}
              onChange={(event) => {
                setSelectedClass(null);
                setRegistration(event.target.value);
              }}
              className="min-h-11 rounded-lg border border-uct-control-border bg-uct-card px-2.5 text-xs font-medium text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
            >
              {academics.programs.map((item) => (
                <option key={item.registration} value={item.registration}>
                  {item.name}
                </option>
              ))}
            </select>
            {schedule && (
              <span>
                · {schedule.semester}° semestre {schedule.academicYear}
              </span>
            )}
          </div>
        ) : (
          program && (
            <p className="text-xs font-medium text-uct-text-secondary md:text-right">
              {program.name}
              {schedule
                ? ` · ${schedule.semester}° semestre ${schedule.academicYear}`
                : ''}
            </p>
          )
        )}
      </header>

      {/* Navegación semanal compacta y acceso rápido a próximas citas */}
      {!isCalendarLoading && hasCalendarContent && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            data-tour="week"
            role="group"
            aria-label="Navegar entre semanas del calendario"
            className="inline-flex items-center gap-1 rounded-xl border border-uct-border bg-uct-card p-1 shadow-2xs"
          >
            <button
              ref={prevWeekBtnRef}
              type="button"
              onClick={() => navigateWeek(weekOffset - 1)}
              aria-label="Semana anterior"
              className="inline-flex size-11 items-center justify-center rounded-lg text-uct-text-secondary transition-colors motion-reduce:transition-none hover:bg-uct-primary/10 hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer"
            >
              <MdChevronLeft className="size-5" aria-hidden="true" />
            </button>

            <span className="min-w-32 px-2 text-center text-xs font-semibold tabular-nums text-uct-base-text">
              {weekRangeLabel}
            </span>

            <button
              type="button"
              onClick={() => navigateWeek(weekOffset + 1)}
              aria-label="Semana siguiente"
              className="inline-flex size-11 items-center justify-center rounded-lg text-uct-text-secondary transition-colors motion-reduce:transition-none hover:bg-uct-primary/10 hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer"
            >
              <MdChevronRight className="size-5" aria-hidden="true" />
            </button>

            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => navigateWeek(0, true)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-uct-primary/10 px-3 text-xs font-semibold text-uct-primary-text transition-colors motion-reduce:transition-none hover:bg-uct-primary/15 focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer"
              >
                <MdToday className="size-4 shrink-0" aria-hidden="true" />
                <span>Hoy</span>
              </button>
            )}
          </div>

          {nextOutOfWeekAppointment && clock && nextOutOfWeekAppointment.fechaIso && (
            <button
              type="button"
              onClick={() =>
                navigateWeek(
                  weekOffsetForIsoDate(
                    clock.isoDate,
                    nextOutOfWeekAppointment.fechaIso!
                  ),
                  true
                )
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-uct-primary/30 bg-uct-primary/10 px-3.5 text-xs font-semibold text-uct-primary-text transition-colors motion-reduce:transition-none hover:bg-uct-primary/15 focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer"
            >
              <span>
                Próxima cita: {nextOutOfWeekAppointment.fechaTexto} · Ver semana
              </span>
            </button>
          )}
        </div>
      )}

      {/* Calendario, carga o estado vacío directo */}
      {isCalendarLoading ? (
        <CalendarSkeleton hourCount={skeletonHourCount} />
      ) : !program && calendarAppointments.length === 0 ? (
        <EmptySchedule
          title="Sin carreras"
          message="No se encontraron carreras asociadas a esta cuenta."
        />
      ) : !hasCalendarContent ? (
        <EmptySchedule
          title={schedule ? 'Sin clases registradas' : 'Horario no disponible'}
          message="Aún no hay asignaturas ni citas registradas para este período."
        />
      ) : (
        <WeeklyCalendarGrid
          schedule={effectiveSchedule}
          todayDay={clock?.dayOfWeek ?? null}
          todayIsoDate={clock?.isoDate ?? null}
          weekStartIso={weekStartIso}
          nowMinutes={clock?.nowMinutes ?? null}
          appointments={calendarAppointments}
          onSelectClass={setSelectedClass}
          onSelectAppointment={setSelectedAppointment}
        />
      )}

      {/* Pie minimalista */}
      {syncedAt && (
        <footer className="pt-1 text-center text-xs text-uct-text-secondary md:text-right">
          <time dateTime={syncedAt}>
            Actualizado {formatSantiagoDateTime(syncedAt)}
          </time>
        </footer>
      )}

      <ClassDetailDialog
        block={selectedClass}
        teacher={selectedTeacher}
        provisional={schedule?.provisional}
        onClose={() => setSelectedClass(null)}
      />

      <AppointmentDetailDialog
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />

      {/* FAB para compartir horario abajo a la derecha */}
      {!isCalendarLoading && hasCalendarContent && (() => {
        const scheduleFilename =
          weekOffset !== 0 && weekStartIso
            ? `horario-uct-${weekStartIso}.png`
            : `horario-uct-${effectiveSchedule.academicYear}-s${effectiveSchedule.semester}.png`;
        return (
          <ShareSpeedDial
            label="Compartir horario semanal"
            filename={scheduleFilename}
            renderImage={() =>
              renderScheduleToPngFile(effectiveSchedule, scheduleFilename, {
                programName: program?.name,
                weekStartIso,
                weekRangeLabel,
                appointments: calendarAppointments,
              })
            }
          />
        );
      })()}
    </div>
  );
}

const CALENDAR_SKELETON_BLOCKS = [
  { col: 0, topPct: 6, heightPct: 16 },
  { col: 0, topPct: 44, heightPct: 18 },
  { col: 1, topPct: 18, heightPct: 18 },
  { col: 2, topPct: 8, heightPct: 16 },
  { col: 2, topPct: 54, heightPct: 18 },
  { col: 3, topPct: 24, heightPct: 20 },
  { col: 4, topPct: 10, heightPct: 16 },
] as const;

function CalendarSkeleton({ hourCount }: { hourCount: number }) {
  const rows = Array.from({ length: hourCount }, (_, idx) => idx);
  const cols = Array.from({ length: 6 }, (_, idx) => idx);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando horario semanal"
      className="space-y-4"
    >
      <span className="sr-only">Cargando horario semanal y citas…</span>

      <div aria-hidden="true" className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-uct-border bg-uct-card p-1 shadow-2xs">
          <Skeleton className="size-11 rounded-lg" />
          <Skeleton className="mx-2 h-4 w-28 rounded-md" />
          <Skeleton className="size-11 rounded-lg" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="overflow-hidden rounded-2xl border border-uct-border bg-uct-card shadow-sm"
      >
        <div className="flex border-b border-uct-border bg-uct-bg/60">
          <div className="w-[calc(3rem*var(--uct-text-scale,1))] shrink-0 border-r border-uct-border/70 sm:w-[calc(3.5rem*var(--uct-text-scale,1))] lg:w-[calc(4rem*var(--uct-text-scale,1))]" />
          <div className="grid flex-1 grid-cols-6">
            {cols.map((col) => (
              <div
                key={col}
                className="flex min-h-11 min-w-0 items-center justify-center border-r border-uct-border/60 px-1 py-2 md:py-2.5 last:border-r-0"
              >
                <Skeleton className="h-5 w-full max-w-10 rounded-full sm:max-w-14" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex [--cal-hour-h:calc(3.75rem*var(--uct-text-scale,1))] sm:[--cal-hour-h:calc(4.25rem*var(--uct-text-scale,1))] lg:[--cal-hour-h:calc(4.75rem*var(--uct-text-scale,1))]">
          <div
            className="relative w-[calc(3rem*var(--uct-text-scale,1))] shrink-0 border-r border-uct-border/70 bg-uct-bg/35 sm:w-[calc(3.5rem*var(--uct-text-scale,1))] lg:w-[calc(4rem*var(--uct-text-scale,1))]"
            style={{ height: `calc(${hourCount} * var(--cal-hour-h))` }}
          >
            {rows.map((row, idx) => (
              <div
                key={row}
                className={
                  idx > 0
                    ? 'flex items-start justify-end border-t border-uct-border/60 pr-1.5 pt-2 sm:pr-2'
                    : 'flex items-start justify-end pr-1.5 pt-2 sm:pr-2'
                }
                style={{ height: 'var(--cal-hour-h)' }}
              >
                <Skeleton className="h-2.5 w-7 rounded-sm sm:w-9" />
              </div>
            ))}
          </div>

          <div
            className="relative grid flex-1 grid-cols-6"
            style={{ height: `calc(${hourCount} * var(--cal-hour-h))` }}
          >
            <div className="pointer-events-none absolute inset-0">
              {rows.map((row, idx) => (
                <div
                  key={row}
                  className={idx > 0 ? 'border-t border-uct-border/60' : undefined}
                  style={{ height: 'var(--cal-hour-h)' }}
                />
              ))}
            </div>

            {cols.map((col) => (
              <div
                key={col}
                className="relative h-full min-w-0 border-r border-uct-border/60 last:border-r-0"
              >
                {CALENDAR_SKELETON_BLOCKS.filter((block) => block.col === col).map(
                  (block, idx) => (
                    <div
                      key={idx}
                      style={{
                        top: `${block.topPct}%`,
                        height: `${block.heightPct}%`,
                      }}
                      className="absolute inset-x-0.5 p-0.5 md:p-1"
                    >
                      <Skeleton className="h-full w-full rounded-lg bg-uct-primary-light/80" />
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptySchedule({ title, message }: { title: string; message: string }) {
  return (
    <div data-tour="empty-schedule" className="flex flex-col items-center justify-center rounded-2xl border border-uct-border bg-uct-card p-8 text-center shadow-xs">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-uct-bg text-uct-primary-text">
        <MdEventNote aria-hidden="true" className="size-6" />
      </div>
      <h2 className="font-heading text-base font-semibold text-uct-base-text">
        {title}
      </h2>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-uct-text-secondary">
        {message}
      </p>
    </div>
  );
}
