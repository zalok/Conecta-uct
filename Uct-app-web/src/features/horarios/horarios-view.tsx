"use client";

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { MdEventNote, MdInfoOutline, MdShare } from 'react-icons/md';
import { useSession } from '@/components/app/session-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import type { WeeklyScheduleClass } from '@/types/schedule';
import { ClassDetailDialog } from './components/class-detail-dialog';
import { ShareScheduleDialog } from './components/share-schedule-dialog';
import { WeeklyCalendarGrid } from './components/weekly-calendar-grid';
import {
  getSantiagoClockKey,
  parseSantiagoClockKey,
  subscribeSantiagoClock,
} from './schedule';

export function HorariosView() {
  const { academics, syncedAt } = useSession();
  const [registration, setRegistration] = useState('');
  const [selectedClass, setSelectedClass] = useState<WeeklyScheduleClass | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const clockKey = useSyncExternalStore(
    subscribeSantiagoClock,
    getSantiagoClockKey,
    () => null,
  );
  const clock = parseSantiagoClockKey(clockKey);

  const program =
    academics.programs.find(item => item.registration === registration) ??
    academics.programs[0];
  const schedule = program?.schedule;

  const selectedTeacher = selectedClass
    ? program?.grades
        ?.find(grade => grade.code === selectedClass.courseCode)
        ?.sections?.find(sec => !selectedClass.section || sec.section === selectedClass.section)
        ?.teachers?.[0]?.name ??
      program?.grades?.find(grade => grade.code === selectedClass.courseCode)?.sections?.[0]
        ?.teachers?.[0]?.name
    : undefined;

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-uct-base-text">
            Mis horarios
          </h1>
          <p className="text-sm leading-relaxed text-uct-text-secondary">
            Tu semana de clases, según el portal UCT.
          </p>
        </div>

        {schedule && schedule.classes.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setShareOpen(true)}
            aria-label="Compartir horario semanal"
            title="Compartir horario semanal"
            className="size-11 shrink-0 rounded-xl border-uct-border bg-uct-card text-uct-base-text hover:border-uct-primary/50 hover:text-uct-primary"
          >
            <MdShare aria-hidden="true" className="size-5" />
          </Button>
        )}
      </header>

      {academics.programs.length > 1 ? (
        <div className="space-y-2">
          <label
            htmlFor="schedule-program"
            className="block text-sm font-semibold text-uct-base-text"
          >
            Carrera
          </label>
          <select
            id="schedule-program"
            value={program.registration}
            onChange={event => {
              setSelectedClass(null);
              setShareOpen(false);
              setRegistration(event.target.value);
            }}
            className="min-h-12 w-full rounded-xl border border-uct-border bg-uct-card px-3 text-base text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
          >
            {academics.programs.map(item => (
              <option key={item.registration} value={item.registration}>
                {item.name} · Plan {item.plan} · Registro {item.registration}
              </option>
            ))}
          </select>
        </div>
      ) : (
        program && (
          <p className="font-heading text-base font-semibold text-uct-base-text">
            {program.name}
          </p>
        )
      )}

      {schedule && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-uct-base-text">
            {schedule.semester}° semestre · {schedule.academicYear}
          </p>
          {schedule.provisional && <Chip variant="gold">Horario provisional</Chip>}
        </div>
      )}

      {!program ? (
        <EmptySchedule
          title="Sin carreras asociadas"
          message="El portal no devolvió carreras para esta cuenta."
        />
      ) : !schedule ? (
        <EmptySchedule
          title="Horario aún no disponible"
          message="Tu sesión todavía no incluye un horario. Vuelve a ingresar solicitando actualizar la información del portal."
        />
      ) : schedule.classes.length === 0 ? (
        <EmptySchedule
          title="Sin clases registradas"
          message="El portal devolvió un horario vacío para esta carrera y período."
        />
      ) : (
        <div className="space-y-3">
          {schedule.provisional && (
            <p className="flex gap-2 text-sm leading-relaxed text-uct-text-secondary">
              <MdInfoOutline aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              El portal marca este horario como provisional. Sus bloques pueden cambiar.
            </p>
          )}

          <WeeklyCalendarGrid
            schedule={schedule}
            todayDay={clock?.dayOfWeek ?? null}
            nowMinutes={clock?.nowMinutes ?? null}
            onSelectClass={setSelectedClass}
          />

          <p className="text-xs text-uct-text-secondary">
            Toca una clase para ver sala y detalles.
          </p>
        </div>
      )}

      <footer className="space-y-1 border-t border-uct-border pt-4 text-xs leading-relaxed text-uct-text-secondary">
        <p>
          Última sincronización:{' '}
          <time dateTime={syncedAt}>
            {new Intl.DateTimeFormat('es-CL', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'America/Santiago',
            }).format(new Date(syncedAt))}
          </time>
          .
        </p>
        {schedule && (
          <p>Horas locales de Santiago. Los bloques representan una semana del período indicado.</p>
        )}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-uct-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          Gestionar sesión y actualizar datos
        </Link>
      </footer>

      <ClassDetailDialog
        block={selectedClass}
        teacher={selectedTeacher}
        provisional={schedule?.provisional}
        onClose={() => setSelectedClass(null)}
      />

      {schedule && schedule.classes.length > 0 && (
        <ShareScheduleDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          schedule={schedule}
          programName={program?.name}
        />
      )}
    </div>
  );
}

function EmptySchedule({ title, message }: { title: string; message: string }) {
  return (
    <section className="space-y-3 rounded-xl border border-uct-border bg-uct-card p-5">
      <MdEventNote aria-hidden="true" className="size-8 text-uct-primary" />
      <h2 className="font-heading text-lg font-semibold text-uct-base-text">{title}</h2>
      <p className="text-sm leading-relaxed text-uct-text-secondary">{message}</p>
    </section>
  );
}
