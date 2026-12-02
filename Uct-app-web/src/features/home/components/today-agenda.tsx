"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  MdAccessTime,
  MdArrowForward,
  MdCheckCircleOutline,
  MdEventNote,
  MdPersonOutline,
  MdPlace,
} from 'react-icons/md';
import { RoomDetailDialog } from '@/components/campus/room-detail-dialog';
import { Chip } from '@/components/ui/chip';
import { Skeleton } from '@/components/ui/skeleton';
import { courseTone } from '@/features/horarios/course-palette';
import {
  formatRelativeDuration,
  resolveLiveDayAgenda,
} from '@/features/horarios/schedule';
import {
  resolveCampusRoom,
  type ResolvedRoomLocation,
} from '@/lib/campus-room';
import { cn } from '@/lib/utils';
import type { ScheduleBlock } from '@/types/schedule';

interface TodayAgendaProps {
  blocks: ScheduleBlock[];
  nowMinutes: number | null;
  hasSchedule?: boolean;
  provisional?: boolean;
}

export function TodayAgenda({
  blocks,
  nowMinutes,
  hasSchedule = true,
  provisional = false,
}: TodayAgendaProps) {
  const [selectedLocation, setSelectedLocation] =
    useState<ResolvedRoomLocation | null>(null);

  if (nowMinutes === null) {
    return (
      <section data-tour="agenda" aria-label="Horario de hoy" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-bold text-uct-base-text">
            Horario de hoy
          </h2>
          <Link
            href="/horarios"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
          >
            <span>Ver semana</span>
            <MdArrowForward aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
        <Skeleton className="h-36 w-full rounded-2xl" />
      </section>
    );
  }

  if (!hasSchedule) {
    return (
      <section data-tour="agenda" className="space-y-3 rounded-2xl border border-uct-border bg-uct-card p-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-uct-bg text-uct-primary-text">
          <MdEventNote aria-hidden="true" className="size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-heading text-base font-semibold text-uct-base-text">
            Horario no disponible
          </h2>
          <p className="text-xs text-uct-text-secondary">
            Aún no hay asignaturas registradas para este período.
          </p>
        </div>
        <Link
          href="/horarios"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          <span>Ver horarios</span>
          <MdArrowForward aria-hidden="true" className="size-3.5" />
        </Link>
      </section>
    );
  }

  const agenda = resolveLiveDayAgenda(blocks, nowMinutes);

  if (agenda.status === 'empty') {
    return (
      <section data-tour="agenda" className="space-y-3 rounded-2xl border border-uct-border bg-uct-card p-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-uct-bg text-uct-primary-text">
          <MdCheckCircleOutline aria-hidden="true" className="size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-heading text-base font-semibold text-uct-base-text">
            Sin clases programadas hoy
          </h2>
          <p className="text-xs text-uct-text-secondary">
            No tienes bloques académicos registrados para esta jornada.
          </p>
        </div>
        <Link
          href="/horarios"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          <span>Ver horario semanal</span>
          <MdArrowForward aria-hidden="true" className="size-3.5" />
        </Link>
      </section>
    );
  }

  if (agenda.status === 'finished') {
    return (
      <section data-tour="agenda" className="space-y-3">
        <AgendaSectionHeader count={blocks.length} />
        <div className="space-y-4 rounded-2xl border border-uct-border bg-uct-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-uct-bg text-uct-success-text">
              <MdCheckCircleOutline aria-hidden="true" className="size-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="font-heading text-sm font-bold text-uct-base-text">
                Jornada finalizada
              </h3>
              <p className="text-xs text-uct-text-secondary">
                Completaste tus clases de hoy.
              </p>
            </div>
          </div>

          <CompletedBlocksList blocks={agenda.completedBlocks} />
        </div>
      </section>
    );
  }

  const activeBlock = agenda.activeBlock!;
  const isLive = agenda.status === 'in-progress';
  const badgeText = formatRelativeDuration(
    agenda.remainingMinutes ?? 0,
    isLive ? 'until-end' : 'until-start',
  );
  const room = activeBlock.room.trim();
  const activeLocation = room
    ? resolveCampusRoom({
        rawRoom: room,
        fallbackBuilding: activeBlock.building,
        fallbackCampus: activeBlock.campus,
      })
    : null;
  const tone = courseTone(activeBlock.courseCode);
  const metaParts = [
    activeBlock.courseCode,
    activeBlock.section && `Sección ${activeBlock.section}`,
    activeBlock.group && `Grupo ${activeBlock.group}`,
  ].filter(Boolean);

  return (
    <section data-tour="agenda" className="space-y-3">
      <AgendaSectionHeader count={blocks.length} />

      <div className="relative overflow-hidden rounded-2xl border border-uct-border bg-uct-card p-5 space-y-3.5">
        {/* Franja de acento lateral idéntica a la paleta del calendario */}
        <span
          aria-hidden="true"
          className={cn('absolute inset-y-0 left-0 w-1.5', tone.accent)}
        />

        {/* Estado en vivo / tiempo relativo */}
        <div className="flex flex-wrap items-center justify-between gap-2 pl-1">
          <span
            className={cn(
              'flex items-center gap-1.5 text-xs font-semibold',
              isLive ? 'text-uct-accent-text' : 'text-uct-primary-text',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2 rounded-full',
                isLive
                  ? 'animate-[pulse_1.5s_ease-in-out_3] motion-reduce:animate-none bg-uct-accent'
                  : 'bg-uct-primary',
              )}
            />
            {isLive ? 'En curso' : 'Próxima clase'}
          </span>

          <div className="flex items-center gap-1.5">
            {provisional && <Chip variant="gold">Provisional</Chip>}
            <Chip variant={isLive ? 'gold' : 'blue'}>{badgeText}</Chip>
          </div>
        </div>

        {/* Asignatura y código */}
        <div className="pl-1">
          <h3 className="font-heading text-lg font-bold tracking-tight text-uct-base-text">
            {activeBlock.courseName}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-uct-text-secondary">
            {metaParts.join(' · ')}
          </p>
        </div>

        {/* Fila de metadatos: Horario, Sala y Docente */}
        <div className="space-y-2 border-t border-uct-border pt-3 pl-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {/* Horario */}
            <div className="flex items-center gap-1.5 font-semibold text-uct-base-text tabular-nums">
              <MdAccessTime
                aria-hidden="true"
                className="size-4 shrink-0 text-uct-primary-text"
              />
              <span>
                {activeBlock.startTime} – {activeBlock.endTime}
              </span>
            </div>

            {/* Sala con detalle directo */}
            {activeLocation ? (
              <button
                type="button"
                onClick={() => setSelectedLocation(activeLocation)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-uct-primary-text hover:bg-uct-primary/10 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
              >
                <MdPlace aria-hidden="true" className="size-4 shrink-0 text-uct-primary-text" />
                <span className="tabular-nums">Sala {activeLocation.displayCode}</span>
                {activeLocation.buildingName && (
                  <span className="font-normal text-uct-text-secondary">
                    · {activeLocation.buildingName}
                  </span>
                )}
              </button>
            ) : (
              <div className="flex min-h-11 items-center gap-1 text-uct-text-secondary">
                <MdPlace aria-hidden="true" className="size-4 shrink-0" />
                <span>Sala no informada</span>
              </div>
            )}
          </div>

          {activeBlock.professor && (
            <div className="flex items-center gap-1.5 text-xs text-uct-text-secondary">
              <MdPersonOutline
                aria-hidden="true"
                className="size-4 shrink-0 text-uct-text-secondary"
              />
              <span>
                Docente:{' '}
                <strong className="font-semibold text-uct-base-text">
                  {activeBlock.professor}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Más tarde hoy */}
        {agenda.upcomingBlocks.length > 0 && (
          <div className="space-y-2 border-t border-uct-border pt-3 pl-1">
            <p className="text-xs font-semibold text-uct-text-secondary">
              Más tarde hoy
            </p>
            <div className="space-y-2">
              {agenda.upcomingBlocks.map(block => {
                const blockTone = courseTone(block.courseCode);
                const blockRoom = block.room.trim();
                const blockLocation = blockRoom
                  ? resolveCampusRoom({
                      rawRoom: blockRoom,
                      fallbackBuilding: block.building,
                      fallbackCampus: block.campus,
                    })
                  : null;
                return (
                  <div
                    key={block.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-uct-border bg-uct-bg/70 p-2.5 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn('size-2 shrink-0 rounded-full', blockTone.accent)}
                      />
                      <span className="shrink-0 font-semibold tabular-nums text-uct-text-secondary">
                        {block.startTime}
                      </span>
                      <span className="wrap-anywhere font-semibold leading-snug text-uct-base-text">
                        {block.courseName}
                      </span>
                    </div>
                    {blockLocation ? (
                      <button
                        type="button"
                        onClick={() => setSelectedLocation(blockLocation)}
                        className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2.5 font-medium text-uct-primary-text hover:bg-uct-primary/10 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary tabular-nums"
                      >
                        Sala {blockLocation.displayCode}
                      </button>
                    ) : (
                      <span className="shrink-0 text-uct-text-secondary">Sin sala</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Clases anteriores colapsables */}
        {agenda.completedBlocks.length > 0 && (
          <details className="border-t border-uct-border pt-2 pl-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-uct-text-secondary hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary">
              Clases anteriores ({agenda.completedBlocks.length})
            </summary>
            <div className="mt-2">
              <CompletedBlocksList blocks={agenda.completedBlocks} />
            </div>
          </details>
        )}
      </div>

      <RoomDetailDialog
        location={selectedLocation}
        onClose={() => setSelectedLocation(null)}
      />
    </section>
  );
}

function AgendaSectionHeader({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h2 className="font-heading text-sm font-bold text-uct-base-text">
          Horario de hoy
        </h2>
        <Chip variant="blue">
          {count} {count === 1 ? 'clase' : 'clases'}
        </Chip>
      </div>
      <Link
        href="/horarios"
        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
      >
        <span>Ver semana</span>
        <MdArrowForward aria-hidden="true" className="size-3.5" />
      </Link>
    </div>
  );
}

function CompletedBlocksList({ blocks }: { blocks: ScheduleBlock[] }) {
  return (
    <ul className="space-y-1.5">
      {blocks.map(block => {
        const room = block.room.trim();
        const blockTone = courseTone(block.courseCode);
        return (
          <li
            key={block.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-uct-bg/60 px-2.5 py-2 text-xs text-uct-text-secondary"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn('size-1.5 shrink-0 rounded-full', blockTone.accent)}
              />
              <span className="shrink-0 tabular-nums">
                {block.startTime}–{block.endTime}
              </span>
              <span className="wrap-anywhere font-medium leading-snug text-uct-base-text/80">
                {block.courseName}
              </span>
            </div>
            <span className="shrink-0 text-uct-text-secondary">
              {room ? `Sala ${room}` : 'Sin sala'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
