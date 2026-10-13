"use client";

import { mockUser } from "@/mocks/user.mock";
import { mockScheduleBlocks } from "@/mocks/schedule.mock";
import { mockTermGrades } from "@/mocks/grades.mock";
import { TodayAgenda } from "./components/today-agenda";
import { UpcomingAppointment } from "./components/upcoming-appointment";
import { ActionGrid } from "./components/action-grid";
import { AcademicGlance } from "./components/academic-glance";

export function HomeView() {
  return (
    <div className="space-y-6">
      {/* Saludo Contextual */}
      <section className="space-y-1">
        <p className="text-xs font-semibold text-uct-text-secondary uppercase tracking-wider">
          Lunes 13 de octubre, 2026
        </p>
        <h1 className="text-2xl font-bold font-heading text-uct-base-text tracking-tight">
          Hola, {mockUser.firstName} 👋
        </h1>
      </section>

      {/* 1. Tu Jornada Hoy (Hero + Cronograma con deep-link a campus) */}
      <TodayAgenda blocks={mockScheduleBlocks} />

      {/* 2. Cita de Atención Docente Agendada (Simulación si existe) */}
      <UpcomingAppointment />

      {/* 3. Servicios Frecuentes (Buscar Sala, Atención, Malla, Pagos) */}
      <ActionGrid />

      {/* 4. Salud Académica Consolidada */}
      <AcademicGlance grades={mockTermGrades} />
    </div>
  );
}
