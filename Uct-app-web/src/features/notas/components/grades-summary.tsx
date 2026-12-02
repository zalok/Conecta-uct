import { MdSchool, MdCheckCircleOutline, MdOutlineClass, MdAssignmentTurnedIn } from "react-icons/md";
import type { TermGrades } from "@/types/grade";
import type { EnrichedCourseGrade } from "../grade-adapter";

interface GradesSummaryProps {
  termGrades: TermGrades;
  courses: EnrichedCourseGrade[];
}

export function GradesSummary({ termGrades, courses }: GradesSummaryProps) {
  const average = termGrades.termAverage;

  // Asistencia promedio acumulada entre cursos que tienen registros
  const coursesWithAttendance = courses.filter((c) => typeof c.currentAttendance === "number");
  const avgAttendance = coursesWithAttendance.length > 0
    ? Math.round(coursesWithAttendance.reduce((acc, c) => acc + (c.currentAttendance ?? 0), 0) / coursesWithAttendance.length)
    : undefined;

  // Conteo de evaluaciones totales y rendidas
  const totalEvaluations = courses.reduce((acc, c) => acc + c.rawEvaluations.length, 0);
  const gradedEvaluations = courses.reduce(
    (acc, c) => acc + c.rawEvaluations.filter((e) => typeof e.grade === "number").length,
    0,
  );

  const statusLabel = average !== undefined
    ? average >= 6.0
      ? "Rendimiento Sobresaliente"
      : average >= 5.0
        ? "Buen Rendimiento"
        : average >= 4.0
          ? "Rendimiento Regular"
          : "En Riesgo Académico"
    : "Sin calificaciones ingresadas";

  return (
    <section
      aria-labelledby="grades-summary-heading"
      className="bg-uct-card border border-uct-border rounded-2xl p-5 shadow-sm flex flex-col gap-4 md:flex-row md:items-center md:justify-between lg:flex-col lg:items-stretch"
    >
      <h2 id="grades-summary-heading" className="sr-only">
        Resumen de calificaciones
      </h2>
      {/* Promedio Principal Hero */}
      <div className="flex items-start justify-between gap-3 md:flex-1 lg:flex-none">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-uct-text-secondary uppercase tracking-wider">
            {termGrades.termName}
          </span>
          <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
            <span className="text-4xl font-extrabold tabular-nums text-uct-primary-text font-heading tracking-tight">
              {average !== undefined ? average.toFixed(1) : (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">Sin promedio</span>
                </>
              )}
            </span>
            <div className="space-y-0.5">
              <span className={`block text-xs font-bold ${average !== undefined && average < 4.0 ? "text-uct-danger-text" : "text-uct-success-text"}`}>
                {statusLabel}
              </span>
              <span className="block text-xs text-uct-text-secondary">
                Promedio ponderado semestral
              </span>
            </div>
          </div>
        </div>

        <div className="size-12 rounded-2xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text flex items-center justify-center shrink-0 shadow-inner">
          <MdSchool aria-hidden="true" className="size-7" />
        </div>
      </div>

      {/* Mini Métricas Clave (fluida hasta 200% escala) */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(5.5rem*var(--uct-text-scale,1))),1fr))] gap-2 pt-3 border-t border-uct-border text-center md:border-t-0 md:border-l md:pt-0 md:pl-5 md:min-w-72 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-3 lg:min-w-0">
        {/* Asignaturas */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-secondary mb-0.5">
            <MdOutlineClass aria-hidden="true" className="size-3.5 text-uct-primary-text shrink-0" />
            <span className="text-xs font-semibold">Ramos</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {courses.length}
          </span>
          <span className="block text-xs text-uct-text-secondary">inscritos</span>
        </div>

        {/* Asistencia */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-secondary mb-0.5">
            <MdCheckCircleOutline aria-hidden="true" className="size-3.5 text-uct-success-text shrink-0" />
            <span className="text-xs font-semibold">Asistencia</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {avgAttendance !== undefined ? `${avgAttendance}%` : (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">Sin dato</span>
              </>
            )}
          </span>
          <span className="block text-xs text-uct-text-secondary">global</span>
        </div>

        {/* Evaluaciones */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-secondary mb-0.5">
            <MdAssignmentTurnedIn aria-hidden="true" className="size-3.5 text-uct-accent-text shrink-0" />
            <span className="text-xs font-semibold">Avance</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {gradedEvaluations}/{totalEvaluations}
          </span>
          <span className="block text-xs text-uct-text-secondary">evaluaciones</span>
        </div>
      </div>
    </section>
  );
}
