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
  const coursesWithAttendance = courses.filter(c => typeof c.currentAttendance === 'number');
  const avgAttendance = coursesWithAttendance.length > 0
    ? Math.round(coursesWithAttendance.reduce((acc, c) => acc + (c.currentAttendance ?? 0), 0) / coursesWithAttendance.length)
    : undefined;

  // Conteo de evaluaciones totales y rendidas
  const totalEvaluations = courses.reduce((acc, c) => acc + c.rawEvaluations.length, 0);
  const gradedEvaluations = courses.reduce(
    (acc, c) => acc + c.rawEvaluations.filter(e => typeof e.grade === 'number').length,
    0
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
    <section className="bg-uct-card border border-uct-border rounded-2xl p-5 shadow-sm space-y-4">
      {/* Promedio Principal Hero */}
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold text-uct-text-secondary uppercase tracking-wider">
            {termGrades.termName}
          </span>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="text-4xl font-extrabold tabular-nums text-uct-primary font-heading tracking-tight">
              {average !== undefined ? average.toFixed(1) : "—"}
            </span>
            <div className="space-y-0.5">
              <span className={`block text-xs font-bold ${average !== undefined && average < 4.0 ? 'text-uct-danger-text' : 'text-uct-success-text'}`}>
                {statusLabel}
              </span>
              <span className="block text-(length:--uct-font-size-11) text-uct-text-muted">
                Promedio ponderado semestral
              </span>
            </div>
          </div>
        </div>

        <div className="w-12 h-12 rounded-2xl bg-uct-primary-light text-uct-primary flex items-center justify-center shrink-0 shadow-inner">
          <MdSchool className="w-7 h-7" />
        </div>
      </div>

      {/* Mini Métricas Clave */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-uct-border text-center">
        {/* Asignaturas */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-muted mb-0.5">
            <MdOutlineClass className="w-3.5 h-3.5 text-uct-primary" />
            <span className="text-(length:--uct-font-size-10) font-semibold uppercase tracking-wider">Ramos</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {courses.length}
          </span>
          <span className="block text-(length:--uct-font-size-10) text-uct-text-muted">inscritos</span>
        </div>

        {/* Asistencia */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-muted mb-0.5">
            <MdCheckCircleOutline className="w-3.5 h-3.5 text-uct-success-text" />
            <span className="text-(length:--uct-font-size-10) font-semibold uppercase tracking-wider">Asistencia</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {avgAttendance !== undefined ? `${avgAttendance}%` : "—"}
          </span>
          <span className="block text-(length:--uct-font-size-10) text-uct-text-muted">global</span>
        </div>

        {/* Evaluaciones */}
        <div className="p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50">
          <div className="flex items-center justify-center gap-1 text-uct-text-muted mb-0.5">
            <MdAssignmentTurnedIn className="w-3.5 h-3.5 text-uct-accent-text" />
            <span className="text-(length:--uct-font-size-10) font-semibold uppercase tracking-wider">Avance</span>
          </div>
          <span className="text-base font-bold tabular-nums text-uct-base-text font-heading">
            {gradedEvaluations}/{totalEvaluations}
          </span>
          <span className="block text-(length:--uct-font-size-10) text-uct-text-muted">evaluaciones</span>
        </div>
      </div>
    </section>
  );
}
