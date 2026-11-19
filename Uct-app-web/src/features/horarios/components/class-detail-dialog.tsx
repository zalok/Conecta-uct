"use client";

import Link from 'next/link';
import {
  MdAccessTime,
  MdInfoOutline,
  MdMap,
  MdMeetingRoom,
  MdPersonOutline,
  MdPlace,
} from 'react-icons/md';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
    ? WEEKDAYS.find(day => day.value === block.dayOfWeek)?.name ?? 'Día'
    : '';
  const room = block?.room.trim() ?? '';
  const building = block?.building.trim() ?? '';
  const campus = block?.campus.trim() ?? '';
  const tone = block ? courseTone(block.courseCode) : null;
  const metaParts = block
    ? [
        block.courseCode,
        block.section && `Sección ${block.section}`,
        block.group && `Grupo ${block.group}`,
      ].filter(Boolean)
    : [];

  return (
    <Dialog
      open={Boolean(block)}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {block && tone && (
          <>
            <DialogHeader className="pr-8">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', tone.accent)} />
                <DialogTitle className="text-lg font-bold leading-snug text-uct-base-text">
                  {block.courseName}
                </DialogTitle>
              </div>
              {metaParts.length > 0 && (
                <DialogDescription className="text-xs font-medium text-uct-text-secondary">
                  {metaParts.join(' · ')}
                </DialogDescription>
              )}
            </DialogHeader>

            <dl className="space-y-3 text-sm text-uct-base-text">
              <div className="flex items-start gap-2.5">
                <MdAccessTime
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-primary"
                />
                <div>
                  <dt className="sr-only">Día y horario</dt>
                  <dd className="font-semibold tabular-nums">
                    {dayName} · {block.startTime} – {block.endTime}
                  </dd>
                  {(block.periodStart || block.periodEnd) && (
                    <dd className="mt-0.5 text-xs text-uct-text-secondary">
                      Período: {block.periodStart || 'Inicio no informado'} –{' '}
                      {block.periodEnd || 'Término no informado'}
                    </dd>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MdMeetingRoom
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-primary"
                />
                <div>
                  <dt className="sr-only">Sala y edificio</dt>
                  <dd className="font-medium">
                    {room ? `Sala ${room}` : 'Sala no informada'}
                    {building && ` · ${building}`}
                  </dd>
                </div>
              </div>

              {campus && (
                <div className="flex items-start gap-2.5">
                  <MdPlace
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-uct-primary"
                  />
                  <div>
                    <dt className="sr-only">Campus</dt>
                    <dd className="text-uct-text-secondary">{campus}</dd>
                  </div>
                </div>
              )}

              {teacher && (
                <div className="flex items-start gap-2.5">
                  <MdPersonOutline
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-uct-primary"
                  />
                  <div>
                    <dt className="sr-only">Docente</dt>
                    <dd className="text-uct-text-secondary">
                      Docente: <span className="font-medium text-uct-base-text">{teacher}</span>
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            {provisional && (
              <p className="flex items-start gap-2 rounded-xl border border-uct-border bg-uct-bg px-3 py-2.5 text-xs leading-relaxed text-uct-text-secondary">
                <MdInfoOutline aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-uct-primary" />
                <span>Horario marcado como provisional por el portal; su sala u horario podría cambiar.</span>
              </p>
            )}

            <DialogFooter className="gap-2 sm:justify-between">
              <DialogClose render={<Button variant="outline" className="min-h-11" />}>
                Cerrar
              </DialogClose>
              {room && (
                <Link
                  href={`/campus?sala=${encodeURIComponent(room.toLowerCase())}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-uct-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-uct-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
                >
                  <MdMap aria-hidden="true" className="size-4" />
                  <span>Ver sala en el mapa</span>
                </Link>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
