"use client";

import { useSyncExternalStore } from 'react';
import { useSession } from '@/components/app/session-provider';
import {
  classesForDay,
  getSantiagoClockKey,
  parseSantiagoClockKey,
  subscribeSantiagoClock,
} from '@/features/horarios/schedule';
import { getTermGradesFromProgram } from '@/features/notas/grade-adapter';
import type { ScheduleBlock } from '@/types/schedule';
import { AcademicGlance } from './components/academic-glance';
import { ActionGrid } from './components/action-grid';
import { TodayAgenda } from './components/today-agenda';
import { UpcomingAppointment } from './components/upcoming-appointment';

export function HomeView() {
  const session = useSession();
  const fullName = session.user.fullName || session.academics.student?.fullName || '';
  const rawFirstName = fullName.trim().split(/\s+/)[0] || 'Estudiante';
  const firstName =
    rawFirstName.charAt(0).toUpperCase() + rawFirstName.slice(1).toLowerCase();

  const clockKey = useSyncExternalStore(
    subscribeSantiagoClock,
    getSantiagoClockKey,
    () => null,
  );
  const clock = parseSantiagoClockKey(clockKey);

  const program = session.academics.programs[0];
  const schedule = program?.schedule;
  const dayClasses =
    schedule && clock ? classesForDay(schedule, clock.dayOfWeek) : [];

  const todayBlocks: ScheduleBlock[] = dayClasses.map((cls, idx) => {
    const teacher =
      program?.grades
        ?.find(g => g.code === cls.courseCode)
        ?.sections?.find(sec => !cls.section || sec.section === cls.section)
        ?.teachers?.[0]?.name ??
      program?.grades?.find(g => g.code === cls.courseCode)?.sections?.[0]
        ?.teachers?.[0]?.name;

    return {
      id: `${cls.courseCode}-${cls.dayOfWeek}-${cls.startTime}-${cls.section}-${cls.group}-${idx}`,
      type: 'clase',
      courseName: cls.courseName,
      courseCode: cls.courseCode,
      room: cls.room,
      building: cls.building || undefined,
      campus: cls.campus || undefined,
      section: cls.section || undefined,
      group: cls.group || undefined,
      professor: teacher,
      startTime: cls.startTime,
      endTime: cls.endTime,
    };
  });

  const termGrades = getTermGradesFromProgram(program);

  return (
    <div className="space-y-6">
      {/* Saludo Contextual */}
      <section className="space-y-1">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-uct-base-text">
          Hola, {firstName}
        </h1>
        <p className="flex min-h-4 items-center gap-2 text-xs font-medium text-uct-text-secondary">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-uct-accent" />
          <span>{clock?.dateLabel ?? '\u00A0'}</span>
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* 1. Tu Jornada Hoy (en vivo) */}
          <TodayAgenda
            blocks={todayBlocks}
            nowMinutes={clock?.nowMinutes ?? null}
            hasSchedule={Boolean(schedule)}
            provisional={Boolean(schedule?.provisional)}
          />

          {/* 2. Cita de Atención Docente Agendada (Simulación si existe) */}
          <UpcomingAppointment />

          <ActionGrid />
        </div>

        {/* 4. Salud Académica Consolidada */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <AcademicGlance grades={termGrades} />
        </div>
      </div>
    </div>
  );
}
