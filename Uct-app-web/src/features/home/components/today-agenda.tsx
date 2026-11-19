import Link from 'next/link';
import {
  MdAccessTime,
  MdArrowForward,
  MdCheckCircleOutline,
  MdEventNote,
  MdMeetingRoom,
  MdOpenInNew,
  MdPersonOutline,
} from 'react-icons/md';
import { Chip } from '@/components/ui/chip';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatRelativeDuration,
  resolveLiveDayAgenda,
} from '@/features/horarios/schedule';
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
  if (nowMinutes === null) {
    return (
      <section aria-label="Tu jornada hoy" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-uct-base-text">
            Tu Jornada Hoy
          </h2>
          <Link
            href="/horarios"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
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
      <section className="space-y-3 rounded-2xl border border-uct-border bg-uct-card p-6 text-center shadow-sm">
        <MdEventNote aria-hidden="true" className="mx-auto size-8 text-uct-primary" />
        <div className="space-y-1">
          <h2 className="font-heading text-base font-bold text-uct-base-text">
            Horario aún no disponible
          </h2>
          <p className="text-xs text-uct-text-secondary">
            Tu sesión todavía no incluye un horario semanal cargado.
          </p>
        </div>
        <Link
          href="/horarios"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          <span>Ir a Mis horarios</span>
          <MdArrowForward aria-hidden="true" className="size-3.5" />
        </Link>
      </section>
    );
  }

  const agenda = resolveLiveDayAgenda(blocks, nowMinutes);

  if (agenda.status === 'empty') {
    return (
      <section className="space-y-3 rounded-2xl border border-uct-border bg-uct-card p-6 text-center shadow-sm">
        <MdCheckCircleOutline
          aria-hidden="true"
          className="mx-auto size-8 text-uct-success-text"
        />
        <div className="space-y-1">
          <h2 className="font-heading text-base font-bold text-uct-base-text">
            Sin clases programadas para hoy
          </h2>
          <p className="text-xs text-uct-text-secondary">
            ¡Aprovecha el día para estudiar o descansar!
          </p>
        </div>
        <Link
          href="/horarios"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          <span>Consultar horario semanal completo</span>
          <MdArrowForward aria-hidden="true" className="size-3.5" />
        </Link>
      </section>
    );
  }

  if (agenda.status === 'finished') {
    return (
      <section className="space-y-3">
        <AgendaSectionHeader count={blocks.length} />
        <div className="space-y-4 rounded-2xl border border-uct-border bg-uct-card p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <MdCheckCircleOutline
              aria-hidden="true"
              className="mt-0.5 size-6 shrink-0 text-uct-success-text"
            />
            <div className="space-y-0.5">
              <h3 className="font-heading text-base font-bold text-uct-base-text">
                Jornada de hoy finalizada
              </h3>
              <p className="text-xs text-uct-text-secondary">
                Ya terminaron tus bloques programados para hoy.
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
  const metaParts = [
    activeBlock.courseCode,
    activeBlock.section && `Sección ${activeBlock.section}`,
    activeBlock.group && `Grupo ${activeBlock.group}`,
  ].filter(Boolean);

  return (
    <section className="space-y-3">
      <AgendaSectionHeader count={blocks.length} />

      <div
        className={cn(
          'space-y-4 rounded-2xl border border-uct-border bg-uct-card p-5 shadow-sm',
          isLive && 'border-l-4 border-l-uct-accent',
        )}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cn(
                'flex items-center gap-1.5 text-xs font-semibold',
                isLive ? 'text-uct-accent-text' : 'text-uct-primary',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  isLive ? 'animate-pulse bg-uct-accent' : 'bg-uct-primary',
                )}
              />
              {isLive ? 'En curso' : 'Próxima clase'}
            </span>

            <div className="flex items-center gap-1.5">
              {provisional && <Chip variant="default">Provisional</Chip>}
              <Chip variant={isLive ? 'gold' : 'blue'}>{badgeText}</Chip>
            </div>
          </div>

          <div>
            <h3 className="font-heading text-lg font-bold tracking-tight text-uct-base-text">
              {activeBlock.courseName}
            </h3>
            <p className="mt-0.5 text-xs text-uct-text-secondary">
              {metaParts.join(' · ')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-uct-border pt-2.5">
            <div className="flex items-start gap-2">
              <MdAccessTime
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-uct-text-secondary"
              />
              <div>
                <p className="text-xs uppercase text-uct-text-muted">Horario</p>
                <p className="text-xs font-semibold tabular-nums text-uct-base-text">
                  {activeBlock.startTime} – {activeBlock.endTime}
                </p>
              </div>
            </div>

            {room ? (
              <Link
                href={`/campus?sala=${encodeURIComponent(room.toLowerCase())}`}
                className="-m-1 flex items-start gap-2 rounded-lg p-1 transition-colors hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-uct-primary"
                title="Localizar sala en Campus"
              >
                <MdMeetingRoom
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-primary"
                />
                <div className="min-w-0">
                  <p className="text-xs uppercase text-uct-text-muted">Ubicación</p>
                  <p className="flex items-center gap-1 text-xs font-semibold text-uct-primary hover:underline">
                    <span className="truncate">Sala {room}</span>
                    <MdOpenInNew aria-hidden="true" className="size-3 shrink-0" />
                  </p>
                  {activeBlock.building && (
                    <p className="truncate text-xs text-uct-text-secondary">
                      {activeBlock.building}
                    </p>
                  )}
                </div>
              </Link>
            ) : (
              <div className="flex items-start gap-2">
                <MdMeetingRoom
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-text-secondary"
                />
                <div className="min-w-0">
                  <p className="text-xs uppercase text-uct-text-muted">Ubicación</p>
                  <p className="text-xs font-medium text-uct-text-secondary">
                    Sala no informada
                  </p>
                  {activeBlock.building && (
                    <p className="truncate text-xs text-uct-text-secondary">
                      {activeBlock.building}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {activeBlock.professor && (
            <div className="flex items-center gap-2 text-xs text-uct-text-secondary">
              <MdPersonOutline
                aria-hidden="true"
                className="size-4 shrink-0 text-uct-text-muted"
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

        {agenda.upcomingBlocks.length > 0 && (
          <div className="space-y-2.5 border-t border-uct-border pt-3">
            <p className="text-xs font-bold uppercase tracking-wider text-uct-text-secondary">
              Más tarde hoy
            </p>
            <div className="space-y-2">
              {agenda.upcomingBlocks.map(block => {
                const blockRoom = block.room.trim();
                return (
                  <div
                    key={block.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-uct-border/60 bg-uct-bg/80 p-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 font-semibold tabular-nums text-uct-text-secondary">
                        {block.startTime}
                      </span>
                      <span className="truncate font-semibold text-uct-base-text">
                        {block.courseName}
                      </span>
                    </div>
                    {blockRoom ? (
                      <Link
                        href={`/campus?sala=${encodeURIComponent(blockRoom.toLowerCase())}`}
                        className="-my-1 inline-flex min-h-9 shrink-0 items-center rounded-md px-1.5 font-medium text-uct-primary hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
                      >
                        {blockRoom}
                      </Link>
                    ) : (
                      <span className="shrink-0 text-uct-text-muted">Sin sala</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {agenda.completedBlocks.length > 0 && (
          <details className="border-t border-uct-border pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-uct-text-secondary hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary">
              Clases anteriores ({agenda.completedBlocks.length})
            </summary>
            <div className="mt-2">
              <CompletedBlocksList blocks={agenda.completedBlocks} />
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

function AgendaSectionHeader({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-uct-base-text">
          Tu Jornada Hoy
        </h2>
        <Chip variant="blue">
          {count} {count === 1 ? 'clase' : 'clases'}
        </Chip>
      </div>
      <Link
        href="/horarios"
        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-uct-primary hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"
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
        return (
          <li
            key={block.id}
            className="flex items-center justify-between gap-2 rounded-lg bg-uct-bg/60 px-2.5 py-2 text-xs text-uct-text-secondary"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 tabular-nums">
                {block.startTime}–{block.endTime}
              </span>
              <span className="truncate font-medium text-uct-base-text/80">
                {block.courseName}
              </span>
            </div>
            <span className="shrink-0 text-uct-text-muted">
              {room ? `Sala ${room}` : 'Sin sala'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
