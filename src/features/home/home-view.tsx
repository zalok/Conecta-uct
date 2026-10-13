import { mockUser } from "@/mocks/user.mock";
import { mockScheduleBlocks } from "@/mocks/schedule.mock";
import { mockTermGrades } from "@/mocks/grades.mock";
import { QuickLinksCarousel } from "./components/quick-links-carousel";
import { NextClassCard } from "./components/next-class-card";
import { SemesterSummary } from "./components/semester-summary";

export function HomeView() {
  const nextClass = mockScheduleBlocks[0];

  return (
    <div className="space-y-6">
      {/* Saludo y Fecha */}
      <section className="space-y-1">
        <p className="text-xs font-medium text-uct-text-secondary uppercase tracking-wider">
          Lunes 13 de octubre, 2026
        </p>
        <h1 className="text-2xl font-bold font-heading text-uct-base-text tracking-tight">
          Hola, {mockUser.firstName}
        </h1>
        <p className="text-xs text-uct-text-muted">
          RUT: {mockUser.rut} · {mockUser.program}
        </p>
      </section>

      {/* Accesos Rápidos */}
      <QuickLinksCarousel />

      {/* Próxima Clase */}
      {nextClass && <NextClassCard block={nextClass} />}

      {/* Resumen Semestre */}
      <SemesterSummary
        termAverage={mockTermGrades.termAverage}
        todayClassesCount={mockScheduleBlocks.length}
      />
    </div>
  );
}
