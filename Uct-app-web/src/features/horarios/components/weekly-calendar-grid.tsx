"use client";

import type { CSSProperties } from 'react';
import { MdCalendarMonth, MdEventAvailable, MdSchedule, MdTaskAlt } from 'react-icons/md';
import type { SolicitudAtencion } from '@/types/atencion';
import type { WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import { cn } from '@/lib/utils';
import { courseTone } from '../course-palette';
import {
  addDaysToIso,
  classesForDay,
  layoutDayTimeline,
  scheduleHourBounds,
  timeToMinutes,
  visibleWeekdays,
  weekDatesForGrid,
} from '../schedule';

interface WeeklyCalendarGridProps {
  schedule: WeeklySchedule;
  todayDay: number | null;
  todayIsoDate?: string | null;
  weekStartIso: string;
  nowMinutes: number | null;
  appointments?: readonly SolicitudAtencion[];
  onSelectClass: (block: WeeklyScheduleClass) => void;
  onSelectAppointment?: (appointment: SolicitudAtencion) => void;
}

const GRID_COLUMNS: Record<number, string> = {
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7',
};

function appointmentTone(estado: SolicitudAtencion['estado']) {
  if (estado === 'Realizada') {
    return {
      surface:
        'border-dashed bg-teal-500/12 border-teal-700/45 hover:bg-teal-500/20 dark:bg-teal-500/20 dark:border-teal-400/45 dark:hover:bg-teal-500/30',
      accent: 'bg-teal-700 dark:bg-teal-400',
      title: 'text-teal-950 dark:text-teal-100',
      meta: 'text-teal-800 dark:text-teal-200',
      tag: 'Realizada',
      Icon: MdTaskAlt,
    };
  }
  if (estado === 'Confirmada') {
    return {
      surface:
        'border-dashed bg-emerald-500/12 border-emerald-700/45 hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:border-emerald-400/45 dark:hover:bg-emerald-500/30',
      accent: 'bg-emerald-700 dark:bg-emerald-400',
      title: 'text-emerald-950 dark:text-emerald-100',
      meta: 'text-emerald-800 dark:text-emerald-200',
      tag: 'Cita',
      Icon: MdEventAvailable,
    };
  }
  if (estado === 'Reprogramada por docente') {
    return {
      surface:
        'border-dashed bg-blue-500/12 border-blue-700/45 hover:bg-blue-500/20 dark:bg-blue-500/20 dark:border-blue-400/45 dark:hover:bg-blue-500/30',
      accent: 'bg-blue-700 dark:bg-blue-400',
      title: 'text-blue-950 dark:text-blue-100',
      meta: 'text-blue-800 dark:text-blue-200',
      tag: 'Reprog.',
      Icon: MdCalendarMonth,
    };
  }
  return {
    surface:
      'border-dashed bg-amber-500/14 border-amber-700/45 hover:bg-amber-500/22 dark:bg-amber-500/20 dark:border-amber-400/45 dark:hover:bg-amber-500/30',
    accent: 'bg-amber-700 dark:bg-amber-400',
    title: 'text-amber-950 dark:text-amber-100',
    meta: 'text-amber-900 dark:text-amber-200',
    tag: 'Pendiente',
    Icon: MdSchedule,
  };
}

type DayTimelineItem =
  | {
      kind: 'class';
      block: WeeklyScheduleClass;
      startMin: number;
      endMin: number;
      sortKey: string;
    }
  | {
      kind: 'appointment';
      appointment: SolicitudAtencion;
      startMin: number;
      endMin: number;
      sortKey: string;
    };

export function WeeklyCalendarGrid({
  schedule,
  todayDay,
  todayIsoDate = null,
  weekStartIso,
  nowMinutes,
  appointments = [],
  onSelectClass,
  onSelectAppointment,
}: WeeklyCalendarGridProps) {
  const sundayIso = weekStartIso ? addDaysToIso(weekStartIso, 6) : '';
  const hasSundayAppointment =
    Boolean(sundayIso) && appointments.some((app) => app.fechaIso === sundayIso);

  const days = weekDatesForGrid(
    weekStartIso,
    visibleWeekdays(schedule, hasSundayAppointment)
  );
  const weekIsoSet = new Set(days.map((d) => d.isoDate).filter(Boolean));
  const weekAppointments = appointments.filter(
    (app) => app.fechaIso && weekIsoSet.has(app.fechaIso) && app.horaInicio && app.horaFin
  );

  const { startHour, endHour } = scheduleHourBounds(
    schedule,
    weekAppointments.map((app) => ({
      startTime: app.horaInicio!,
      endTime: app.horaFin!,
    }))
  );
  const totalHours = endHour - startHour;
  const totalMinutes = totalHours * 60;
  const minBound = startHour * 60;
  const hours = Array.from({ length: totalHours }, (_, idx) => startHour + idx);
  const gridColsClass = GRID_COLUMNS[days.length] ?? 'grid-cols-5';
  const showNowLine =
    nowMinutes !== null && nowMinutes >= minBound && nowMinutes <= endHour * 60;
  const nowOffsetPct = showNowLine ? ((nowMinutes - minBound) / totalMinutes) * 100 : 0;

  const dayColumns = days.map((day) => {
    const isToday =
      todayIsoDate && day.isoDate
        ? day.isoDate === todayIsoDate
        : day.value === todayDay && !weekStartIso;

    const dayClassItems: DayTimelineItem[] = classesForDay(
      schedule,
      day.value
    ).map((block) => ({
      kind: 'class',
      block,
      startMin: timeToMinutes(block.startTime),
      endMin: timeToMinutes(block.endTime),
      sortKey: `0-${block.startTime}-${block.courseCode}-${block.section}`,
    }));

    const dayAppointmentItems: DayTimelineItem[] = day.isoDate
      ? weekAppointments
          .filter((app) => app.fechaIso === day.isoDate)
          .map((appointment) => ({
            kind: 'appointment',
            appointment,
            startMin: timeToMinutes(appointment.horaInicio!),
            endMin: timeToMinutes(appointment.horaFin!),
            sortKey: `1-${appointment.horaInicio}-${appointment.id}`,
          }))
      : [];

    return {
      day,
      isToday,
      positioned: layoutDayTimeline([...dayClassItems, ...dayAppointmentItems]),
    };
  });

  const maxColCount = Math.max(
    1,
    ...dayColumns.flatMap((col) => col.positioned.map((item) => item.colCount))
  );

  return (
    <section
      aria-label="Calendario semanal de clases y citas"
      className="horarios-surface overflow-hidden rounded-2xl border border-uct-border bg-uct-card shadow-sm"
    >
      <div
        tabIndex={0}
        role="region"
        aria-label="Grilla horaria semanal"
        className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary"
      >
        <div
          className={cn(
            'min-w-0',
            maxColCount >= 2
              ? 'min-w-[560px] md:min-w-0'
              : days.length >= 6 && 'min-w-[480px] sm:min-w-0'
          )}
        >
          {/* Cabecera fija de días */}
          <div className="flex border-b border-uct-border bg-uct-bg/60">
            <div
              aria-hidden="true"
              className="w-[calc(3rem*var(--uct-text-scale,1))] shrink-0 border-r border-uct-border/70 sm:w-[calc(3.5rem*var(--uct-text-scale,1))] lg:w-[calc(4rem*var(--uct-text-scale,1))]"
            />
            <div className={cn('grid flex-1', gridColsClass)}>
              {days.map((day) => {
                const isToday =
                  todayIsoDate && day.isoDate
                    ? day.isoDate === todayIsoDate
                    : day.value === todayDay && !weekStartIso;
                return (
                  <div
                    key={day.value}
                    aria-current={isToday ? 'date' : undefined}
                    className={cn(
                      'flex min-h-11 items-center justify-center border-r border-uct-border/60 px-1 py-2 md:py-2.5 last:border-r-0',
                      isToday && 'bg-uct-primary/8'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 font-heading text-xs font-bold tracking-tight md:text-sm',
                        isToday
                          ? 'bg-uct-primary text-primary-foreground'
                          : 'text-uct-base-text'
                      )}
                    >
                      <span className="sm:hidden">
                        {day.short}
                        {day.dayNumber ? ` ${day.dayNumber}` : ''}
                      </span>
                      <span className="hidden sm:inline">
                        {day.name}
                        {day.dayNumber ? ` ${day.dayNumber}` : ''}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cuerpo proporcional de horas y bloques */}
          <div className="flex [--cal-hour-h:calc(3.75rem*var(--uct-text-scale,1))] sm:[--cal-hour-h:calc(4.25rem*var(--uct-text-scale,1))] lg:[--cal-hour-h:calc(4.75rem*var(--uct-text-scale,1))]">
            {/* Eje horario */}
            <div
              aria-hidden="true"
              className="relative w-[calc(3rem*var(--uct-text-scale,1))] shrink-0 border-r border-uct-border/70 bg-uct-bg/35 sm:w-[calc(3.5rem*var(--uct-text-scale,1))] lg:w-[calc(4rem*var(--uct-text-scale,1))]"
              style={{ height: `calc(${totalHours} * var(--cal-hour-h))` }}
            >
              {hours.map((hour, idx) => (
                <div
                  key={hour}
                  className={cn(
                    'flex items-start justify-end pr-1.5 pt-1 text-(length:--uct-font-size-10) font-medium tabular-nums text-uct-text-secondary sm:pr-2 sm:text-xs',
                    idx > 0 && 'border-t border-uct-border/60'
                  )}
                  style={{ height: 'var(--cal-hour-h)' }}
                >
                  {`${String(hour).padStart(2, '0')}:00`}
                </div>
              ))}
            </div>

            {/* Columnas por día */}
            <div
              className={cn('relative grid flex-1', gridColsClass)}
              style={{ height: `calc(${totalHours} * var(--cal-hour-h))` }}
            >
              {/* Líneas guía horizontales */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {hours.map((hour, idx) => (
                  <div
                    key={hour}
                    className={cn(idx > 0 && 'border-t border-uct-border/60')}
                    style={{ height: 'var(--cal-hour-h)' }}
                  />
                ))}
              </div>

              {dayColumns.map(({ day, isToday, positioned }) => {
                return (
                  <div
                    key={day.value}
                    className={cn(
                      'relative h-full border-r border-uct-border/60 last:border-r-0',
                      isToday && 'bg-uct-primary/4'
                    )}
                  >
                    {positioned.map((item, idx) => {
                      const durationMin = item.endMin - item.startMin;
                      const boxStyle: CSSProperties = {
                        top: `${((item.startMin - minBound) / totalMinutes) * 100}%`,
                        height: `${(durationMin / totalMinutes) * 100}%`,
                        left: `${(item.colIndex / item.colCount) * 100}%`,
                        width: `${(1 / item.colCount) * 100}%`,
                      };

                      if (item.kind === 'appointment') {
                        const { appointment } = item;
                        const tone = appointmentTone(appointment.estado);
                        const StatusIcon = tone.Icon;

                        return (
                          <div
                            key={`appt-${appointment.id}`}
                            style={boxStyle}
                            className="absolute p-0.5 md:p-1"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectAppointment?.(appointment)}
                              aria-label={`${tone.tag} ${appointment.docenteNombre}, ${day.name} de ${appointment.horaInicio} a ${appointment.horaFin}, estado ${appointment.estado}`}
                              title={`Cita: ${appointment.docenteNombre} · ${appointment.horarioTexto} (${appointment.estado})`}
                              className={cn(
                                'group relative flex h-full min-h-7 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg border py-1 pl-2 pr-1 text-left transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-98 motion-reduce:transition-none md:py-1.5 md:pl-3 md:pr-2',
                                tone.surface
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'absolute inset-y-1 left-0.5 w-0.5 rounded-full md:left-1 md:w-1',
                                  tone.accent
                                )}
                              />
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 font-heading text-(length:--uct-font-size-10) font-bold leading-tight sm:text-xs',
                                  tone.title
                                )}
                              >
                                <StatusIcon className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{tone.tag}</span>
                              </span>
                              <span
                                className={cn(
                                  'truncate text-(length:--uct-font-size-10) font-medium sm:text-xs',
                                  tone.meta
                                )}
                              >
                                {appointment.docenteNombre}
                              </span>
                            </button>
                          </div>
                        );
                      }

                      const { block, colCount } = item;
                      const tone = courseTone(block.courseCode);
                      const roomLabel = block.room.trim();

                      return (
                        <div
                          key={`${block.courseCode}-${block.startTime}-${block.section}-${block.group}-${idx}`}
                          style={boxStyle}
                          className="absolute p-0.5 md:p-1"
                        >
                          <button
                            type="button"
                            data-tour="class"
                            onClick={() => onSelectClass(block)}
                            aria-label={`${day.name}, ${block.startTime} a ${block.endTime}, ${block.courseName}, ${roomLabel ? `Sala ${roomLabel}` : 'Sala no informada'}`}
                            title={`${block.courseName} · ${block.startTime}–${block.endTime}${roomLabel ? ` · Sala ${roomLabel}` : ''}`}
                            className={cn(
                              'group relative flex h-full min-h-7 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg border py-1 pl-2 pr-1 text-left transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-98 motion-reduce:transition-none md:py-1.5 md:pl-3 md:pr-2',
                              tone.surface
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                'absolute inset-y-1 left-0.5 w-0.5 rounded-full md:left-1 md:w-1',
                                tone.accent
                              )}
                            />
                            <span
                              className={cn(
                                'font-heading text-(length:--uct-font-size-10) font-semibold leading-tight break-words sm:text-xs lg:text-xs',
                                colCount > 1 ? 'line-clamp-2' : 'line-clamp-2 sm:line-clamp-3',
                                tone.title
                              )}
                            >
                              {block.courseName}
                            </span>
                            {colCount === 1 && durationMin >= 45 && (
                              <>
                                <span
                                  className={cn(
                                    'mt-0.5 block truncate text-(length:--uct-font-size-10) font-medium tabular-nums md:hidden',
                                    tone.meta
                                  )}
                                >
                                  {roomLabel || block.startTime}
                                </span>
                                <span
                                  className={cn(
                                    'mt-1 hidden truncate text-xs font-medium tabular-nums md:block',
                                    tone.meta
                                  )}
                                >
                                  {block.startTime}–{block.endTime}
                                  {roomLabel ? ` · ${roomLabel}` : ''}
                                </span>
                              </>
                            )}
                            {colCount > 1 && durationMin >= 60 && (
                              <span
                                className={cn(
                                  'mt-0.5 hidden truncate text-xs font-medium tabular-nums md:block',
                                  tone.meta
                                )}
                              >
                                {roomLabel || `${block.startTime}–${block.endTime}`}
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}

                    {/* Indicador de hora actual en columna de hoy */}
                    {isToday && showNowLine && (
                      <div
                        aria-hidden="true"
                        style={{ top: `${nowOffsetPct}%` }}
                        className="pointer-events-none absolute inset-x-0 z-10 flex -translate-y-1/2 items-center"
                      >
                        <span className="-ml-1 size-2 shrink-0 rounded-full bg-uct-accent ring-2 ring-uct-card" />
                        <span className="h-0.5 flex-1 bg-uct-accent" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
