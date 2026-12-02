"use client";

import Link from 'next/link';
import {
  MdAccessTime,
  MdInfoOutline,
  MdMap,
  MdMeetingRoom,
  MdPersonOutline,
} from 'react-icons/md';
import { RoomLocationCard } from '@/components/campus/room-location-card';
import { SheetDialog } from '@/components/ui/sheet-dialog';
import {
  getCampusMapActionLabel,
  resolveCampusRoom,
} from '@/lib/campus-room';
import { cn } from '@/lib/utils';
import type { WeeklyScheduleClass } from '@/types/schedule';
import { courseTone } from '../course-palette';
import { WEEKDAYS } from '../schedule';

interface ClassDetailDialogProps {
  block: WeeklyScheduleClass | null;
  teacher?: string;
  provisional?: boolean;
  onClose: () => void;
}

export function ClassDetailDialog({
  block,
  teacher,
  provisional = false,
  onClose,
}: ClassDetailDialogProps) {
  const dayName = block
    ? WEEKDAYS.find((day) => day.value === block.dayOfWeek)?.name ?? 'Día'
    : '';
  const tone = block ? courseTone(block.courseCode) : null;
  const metaParts = block
    ? [
        block.courseCode,
        block.section && `Sección ${block.section}`,
        block.group && `Grupo ${block.group}`,
      ].filter(Boolean)
    : [];

  const location = block
    ? resolveCampusRoom({
        rawRoom: block.room,
        fallbackBuilding: block.building,
        fallbackCampus: block.campus,
      })
    : null;

  const footer = location ? (
    <Link
      href={location.campusHref}
      onClick={onClose}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-uct-primary px-4 text-sm font-semibold text-white shadow-xs transition-all motion-reduce:transition-none hover:bg-uct-primary-hover active:scale-98 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
    >
      <MdMap aria-hidden="true" className="size-4 shrink-0" />
      <span>{getCampusMapActionLabel(location)}</span>
    </Link>
  ) : undefined;

  return (
    <SheetDialog
      open={Boolean(block)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      leading={
        tone ? (
          <span
            aria-hidden="true"
            className={cn('mt-2 size-3 shrink-0 rounded-full', tone.accent)}
          />
        ) : undefined
      }
      title={block?.courseName ?? ''}
      description={metaParts.length > 0 ? metaParts.join(' · ') : undefined}
      closeLabel={
        block ? `Cerrar detalle de ${block.courseName}` : 'Cerrar detalle de clase'
      }
      footer={footer}
    >
      {block && (
        <>
          <dl className="space-y-3 text-sm text-uct-base-text">
            <div>
              <dt className="sr-only">Día y horario</dt>
              <dd className="flex items-start gap-2.5">
                <MdAccessTime
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-primary-text"
                />
                <div className="min-w-0">
                  <p className="font-semibold tabular-nums">
                    {dayName} · {block.startTime} – {block.endTime}
                  </p>
                  {(block.periodStart || block.periodEnd) && (
                    <p className="mt-0.5 text-xs text-uct-text-secondary">
                      Período: {block.periodStart || 'Inicio no informado'} –{' '}
                      {block.periodEnd || 'Término no informado'}
                    </p>
                  )}
                </div>
              </dd>
            </div>

            {teacher && (
              <div>
                <dt className="sr-only">Docente</dt>
                <dd className="flex items-start gap-2.5 text-uct-text-secondary">
                  <MdPersonOutline
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-uct-primary-text"
                  />
                  <span>
                    Docente:{' '}
                    <span className="font-medium text-uct-base-text">{teacher}</span>
                  </span>
                </dd>
              </div>
            )}
          </dl>

          <div className="border-t border-uct-border pt-4">
            {location ? (
              <RoomLocationCard location={location} showRoomHeader />
            ) : (
              <div className="flex items-center gap-2 text-sm text-uct-text-secondary">
                <MdMeetingRoom
                  aria-hidden="true"
                  className="size-4 shrink-0 text-uct-primary-text"
                />
                <span>Sala no informada</span>
              </div>
            )}
          </div>

          {provisional && (
            <p className="flex items-start gap-2 rounded-xl border border-uct-border bg-uct-bg px-3 py-2.5 text-xs leading-relaxed text-uct-text-secondary">
              <MdInfoOutline
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-uct-primary-text"
              />
              <span>
                Horario marcado como provisional por el portal; su sala u horario podría cambiar.
              </span>
            </p>
          )}
        </>
      )}
    </SheetDialog>
  );
}
