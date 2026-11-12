"use client";

import { useSession } from "@/components/app/session-provider";
import { currentScheduleDay, classesForDay } from "@/features/horarios/schedule";
import { getTermGradesFromProgram } from "@/features/notas/grade-adapter";
import type { ScheduleBlock } from "@/types/schedule";
import { TodayAgenda } from "./components/today-agenda";
import { UpcomingAppointment } from "./components/upcoming-appointment";
import { ActionGrid } from "./components/action-grid";
import { AcademicGlance } from "./components/academic-glance";

function formatSantiagoDate(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const formatted = formatter.format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function HomeView() {
  const session = useSession();
  const fullName = session.user.fullName || session.academics.student?.fullName || "";
  const rawFirstName = fullName.trim().split(/\s+/)[0] || "Estudiante";
  const firstName = rawFirstName.charAt(0).toUpperCase() + rawFirstName.slice(1).toLowerCase();

  const program = session.academics.programs[0];
  const todayDay = currentScheduleDay();
  const dayClasses = program?.schedule ? classesForDay(program.schedule, todayDay) : [];

  const todayBlocks: ScheduleBlock[] = dayClasses.map((cls, idx) => {
    const teacher = program?.grades
      ?.find((g) => g.code === cls.courseCode)
      ?.sections?.[0]?.teachers?.[0]?.name;

    return {
      id: `${cls.courseCode}-${cls.dayOfWeek}-${cls.startTime}-${idx}`,
      type: "clase",
      courseName: cls.courseName,
      courseCode: cls.courseCode,
      room: cls.room,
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
        <p className="text-xs font-semibold text-uct-text-secondary uppercase tracking-wider">
          {formatSantiagoDate()}
        </p>
        <h1 className="text-2xl font-bold font-heading text-uct-base-text tracking-tight">
          Hola, {firstName} 👋
        </h1>
      </section>

      {/* 1. Tu Jornada Hoy (Hero + Cronograma con deep-link a campus) */}
      <TodayAgenda blocks={todayBlocks} />

      {/* 2. Cita de Atención Docente Agendada (Simulación si existe) */}
      <UpcomingAppointment />

      {/* 3. Servicios Frecuentes (Buscar Sala, Atención, Malla, Pagos) */}
      <ActionGrid />

      {/* 4. Salud Académica Consolidada */}
      <AcademicGlance grades={termGrades} />
    </div>
  );
}
