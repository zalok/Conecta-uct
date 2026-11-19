"use client";

import { useState, useSyncExternalStore } from 'react';
import { MdEventNote, MdShare } from 'react-icons/md';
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
    <div className="space-y-4">
      {/* Cabecera unificada y asertiva */}
      <header className="space-y-1">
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
          <div className="flex flex-wrap items-center gap-2 text-xs text-uct-text-secondary">
            <label htmlFor="schedule-program" className="sr-only">
              Carrera
            </label>
            <select
              id="schedule-program"
              value={program?.registration}
              onChange={event => {
                setSelectedClass(null);
                setShareOpen(false);
                setRegistration(event.target.value);
              }}
              className="min-h-9 rounded-lg border border-uct-border bg-uct-card px-2.5 text-xs font-medium text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
            >
              {academics.programs.map(item => (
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
            <p className="text-xs font-medium text-uct-text-secondary">
              {program.name}
              {schedule
                ? ` · ${schedule.semester}° semestre ${schedule.academicYear}`
                : ''}
            </p>
          )
        )}
      </header>

      {/* Calendario o estado vacío directo */}
      {!program ? (
        <EmptySchedule
          title="Sin carreras"
          message="No se encontraron carreras asociadas a esta cuenta."
        />
      ) : !schedule ? (
        <EmptySchedule
          title="Horario no disponible"
          message="Aún no hay asignaturas registradas para este período."
        />
      ) : schedule.classes.length === 0 ? (
        <EmptySchedule
          title="Sin clases registradas"
          message="No hay clases programadas para este período."
        />
      ) : (
        <WeeklyCalendarGrid
          schedule={schedule}
          todayDay={clock?.dayOfWeek ?? null}
          nowMinutes={clock?.nowMinutes ?? null}
          onSelectClass={setSelectedClass}
        />
      )}

      {/* Pie minimalista */}
      {syncedAt && (
        <footer className="pt-1 text-center text-xs text-uct-text-secondary/70">
          <time dateTime={syncedAt}>
            Actualizado{' '}
            {new Intl.DateTimeFormat('es-CL', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'America/Santiago',
            }).format(new Date(syncedAt))}
          </time>
        </footer>
      )}

      {/* Botón flotante (FAB) para compartir abajo a la derecha */}
      {schedule && schedule.classes.length > 0 && (
        <Button
          type="button"
          size="icon"
          onClick={() => setShareOpen(true)}
          aria-label="Compartir horario semanal"
          title="Compartir horario semanal"
          className="fixed bottom-[calc(6.25rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-30 size-12 rounded-full bg-uct-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 hover:bg-uct-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary active:scale-95 sm:right-8 sm:size-14"
        >
          <MdShare aria-hidden="true" className="size-5 sm:size-6" />
        </Button>
      )}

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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-uct-border bg-uct-card p-8 text-center shadow-xs">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-uct-bg text-uct-primary">
        <MdEventNote aria-hidden="true" className="size-6" />
      </div>
      <h2 className="font-heading text-base font-semibold text-uct-base-text">{title}</h2>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-uct-text-secondary">{message}</p>
    </div>
  );
}
