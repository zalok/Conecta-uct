"use client";

import type { CSSProperties } from 'react';
import type { WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import { cn } from '@/lib/utils';
import { courseTone } from '../course-palette';
import {
  classesForDay,
  layoutDayBlocks,
  scheduleHourBounds,
  visibleWeekdays,
} from '../schedule';

interface WeeklyCalendarGridProps {
  schedule: WeeklySchedule;
  todayDay: number | null;
  nowMinutes: number | null;
  onSelectClass: (block: WeeklyScheduleClass) => void;
}

const GRID_COLUMNS: Record<number, string> = {
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7',
};

export function WeeklyCalendarGrid({
  schedule,
  todayDay,
  nowMinutes,
  onSelectClass,
}: WeeklyCalendarGridProps) {
  const days = visibleWeekdays(schedule);
  const { startHour, endHour } = scheduleHourBounds(schedule);
  const totalHours = endHour - startHour;
  const totalMinutes = totalHours * 60;
  const minBound = startHour * 60;
  const hours = Array.from({ length: totalHours }, (_, idx) => startHour + idx);
  const gridColsClass = GRID_COLUMNS[days.length] ?? 'grid-cols-5';
  const showNowLine =
    nowMinutes !== null && nowMinutes >= minBound && nowMinutes <= endHour * 60;
  const nowOffsetPct = showNowLine ? ((nowMinutes - minBound) / totalMinutes) * 100 : 0;

  return (
    <section
      aria-label="Calendario semanal de clases"
      className="horarios-surface overflow-hidden rounded-2xl border border-uct-border bg-uct-card shadow-sm"
    >
      <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-uct-primary">
        <div className={cn('min-w-0', days.length >= 6 && 'min-w-[480px] sm:min-w-0')}>
          {/* Cabecera fija de días */}
          <div className="flex border-b border-uct-border bg-uct-bg/60">
            <div
              aria-hidden="true"
              className="w-11 shrink-0 border-r border-uct-border/70 sm:w-14 lg:w-16"
            />
            <div className={cn('grid flex-1', gridColsClass)}>
              {days.map(day => {
                const isToday = day.value === todayDay;
                return (
                  <div
                    key={day.value}
                    aria-current={isToday ? 'date' : undefined}
                    className={cn(
                      'flex min-h-11 items-center justify-center border-r border-uct-border/60 px-1 py-2 md:py-2.5 last:border-r-0',
                      isToday && 'bg-uct-primary/8',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex items-center justify-center rounded-full px-2 py-0.5 font-heading text-xs font-bold tracking-tight md:text-sm',
                        isToday
                          ? 'bg-uct-primary text-primary-foreground'
                          : 'text-uct-base-text',
                      )}
                    >
                      <span className="sm:hidden">{day.short}</span>
                      <span className="hidden sm:inline">{day.name}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cuerpo proporcional de horas y bloques */}
          <div className="flex [--cal-hour-h:58px] sm:[--cal-hour-h:68px] lg:[--cal-hour-h:76px]">
            {/* Eje horario */}
            <div
              aria-hidden="true"
              className="relative w-11 shrink-0 border-r border-uct-border/70 bg-uct-bg/35 sm:w-14 lg:w-16"
              style={{ height: `calc(${totalHours} * var(--cal-hour-h))` }}
            >
              {hours.map((hour, idx) => (
                <div
                  key={hour}
                  className={cn(
                    'flex items-start justify-end pr-1.5 pt-1 text-(length:--uct-font-size-10) font-medium tabular-nums text-uct-text-secondary sm:pr-2 sm:text-xs',
                    idx > 0 && 'border-t border-uct-border/60',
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

              {days.map(day => {
                const isToday = day.value === todayDay;
                const positioned = layoutDayBlocks(classesForDay(schedule, day.value));

                return (
                  <div
                    key={day.value}
                    className={cn(
                      'relative h-full border-r border-uct-border/60 last:border-r-0',
                      isToday && 'bg-uct-primary/4',
                    )}
                  >
                    {positioned.map((item, idx) => {
                      const { block, startMin, endMin, colIndex, colCount } = item;
                      const tone = courseTone(block.courseCode);
                      const durationMin = endMin - startMin;
                      const roomLabel = block.room.trim();
                      const boxStyle: CSSProperties = {
                        top: `${((startMin - minBound) / totalMinutes) * 100}%`,
                        height: `${(durationMin / totalMinutes) * 100}%`,
                        left: `${(colIndex / colCount) * 100}%`,
                        width: `${(1 / colCount) * 100}%`,
                      };

                      return (
                        <div
                          key={`${block.courseCode}-${block.startTime}-${block.section}-${block.group}-${idx}`}
                          style={boxStyle}
                          className="absolute p-0.5 md:p-1"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectClass(block)}
                            aria-label={`${day.name}, ${block.startTime} a ${block.endTime}, ${block.courseName}, ${roomLabel ? `Sala ${roomLabel}` : 'Sala no informada'}`}
                            title={`${block.courseName} · ${block.startTime}–${block.endTime}${roomLabel ? ` · Sala ${roomLabel}` : ''}`}
                            className={cn(
                              'group relative flex h-full min-h-7 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg border py-1 pl-2 pr-1 text-left transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-98 motion-reduce:transition-none md:py-1.5 md:pl-3 md:pr-2',
                              tone.surface,
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className={cn('absolute inset-y-1 left-0.5 w-0.5 rounded-full md:left-1 md:w-1', tone.accent)}
                            />
                            <span
                              className={cn(
                                'font-heading text-(length:--uct-font-size-10) font-semibold leading-tight break-words sm:text-xs lg:text-xs',
                                colCount > 1 ? 'line-clamp-2' : 'line-clamp-2 sm:line-clamp-3',
                                tone.title,
                              )}
                            >
                              {block.courseName}
                            </span>
                            {colCount === 1 && durationMin >= 45 && (
                              <>
                                <span
                                  className={cn(
                                    'mt-0.5 block truncate text-(length:--uct-font-size-10) font-medium tabular-nums md:hidden',
                                    tone.meta,
                                  )}
                                >
                                  {roomLabel || block.startTime}
                                </span>
                                <span
                                  className={cn(
                                    'mt-1 hidden truncate text-xs font-medium tabular-nums md:block',
                                    tone.meta,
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
                                  tone.meta,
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
