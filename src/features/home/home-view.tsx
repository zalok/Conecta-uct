import { mockUser } from "@/mocks/user.mock";
import { mockScheduleBlocks } from "@/mocks/schedule.mock";
import { mockTermGrades } from "@/mocks/grades.mock";
import { TodayAgenda } from "./components/today-agenda";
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
          Hola, {mockUser.firstName}
        </h1>
        <p className="text-xs text-uct-text-muted">
          RUT: {mockUser.rut} · {mockUser.program}
        </p>
      </section>

      {/* 1. Tu Jornada Hoy (Hero + Cronograma) */}
      <TodayAgenda blocks={mockScheduleBlocks} />

      {/* 2. Servicios Frecuentes (Grid 3-columnas) */}
      <ActionGrid />

      {/* 3. Salud Académica Consolidada */}
      <AcademicGlance grades={mockTermGrades} />
    </div>
  );
}
