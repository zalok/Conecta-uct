import Link from "next/link";
import { MdChevronRight, MdSchool } from "react-icons/md";
import { TermGrades } from "@/types/grade";

interface AcademicGlanceProps {
  grades: TermGrades;
}

export function AcademicGlance({ grades }: AcademicGlanceProps) {
  const average = grades.termAverage ?? 5.8;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
          Salud Académica
        </h2>
        <Link
          href="/notas"
          className="text-xs font-semibold text-uct-primary hover:underline flex items-center gap-0.5"
        >
          Ver detalle
          <MdChevronRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="bg-uct-card border border-uct-border rounded-2xl p-5 shadow-sm space-y-4">
        {/* Promedio Principal */}
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs font-medium text-uct-text-secondary">
              Promedio General Acumulado
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-4xl font-extrabold tabular-nums text-uct-primary font-heading">
                {average.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-uct-success-text">
                Rendimiento Sobresaliente
              </span>
            </div>
          </div>

          <div className="w-11 h-11 rounded-2xl bg-uct-primary-light text-uct-primary flex items-center justify-center shrink-0">
            <MdSchool className="w-6 h-6" />
          </div>
        </div>

        {/* Resumen de Asignaturas del Semestre */}
        <div className="pt-3 border-t border-uct-border space-y-2">
          <div className="flex items-center justify-between text-xs text-uct-text-secondary">
            <span>{grades.termName}</span>
            <span className="font-semibold text-uct-base-text">
              {grades.courses.length} asignaturas inscritas
            </span>
          </div>

          {/* Mini chips con calificaciones parciales */}
          <div className="grid grid-cols-1 gap-1.5 pt-1">
            {grades.courses.map((course) => (
              <div
                key={course.courseCode}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-uct-bg/60 border border-uct-border/50 text-xs"
              >
                <span className="font-medium text-uct-base-text truncate pr-2">
                  {course.courseName}
                </span>
                <span className="font-bold tabular-nums text-uct-primary shrink-0">
                  {course.average?.toFixed(1) ?? "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
