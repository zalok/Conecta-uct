import Link from "next/link";
import { MdChevronRight, MdSchool } from "react-icons/md";
import { TermGrades } from "@/types/grade";

interface AcademicGlanceProps {
  grades: TermGrades;
}

export function AcademicGlance({ grades }: AcademicGlanceProps) {
  const average = grades.termAverage;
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
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-bold text-uct-base-text">
          Salud Académica
        </h2>
        <Link
          data-tour="grades"
          href="/notas"
          aria-label="Ver detalle de notas y salud académica"
          className="inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-xs font-semibold text-uct-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
        >
          <span>Ver detalle</span>
          <MdChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      <div className="bg-uct-card border border-uct-border rounded-2xl p-5 space-y-4">
        {/* Promedio Principal */}
        <div className="flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-uct-text-secondary">
              Promedio General Ponderado
            </span>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <span className="text-4xl font-extrabold tabular-nums text-uct-primary-text font-heading">
                {average !== undefined ? average.toFixed(1) : (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Sin promedio</span>
                  </>
                )}
              </span>
              <span className={`text-xs font-semibold ${average !== undefined && average < 4.0 ? "text-uct-danger-text" : "text-uct-success-text"}`}>
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="size-11 rounded-2xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text flex items-center justify-center shrink-0">
            <MdSchool aria-hidden="true" className="size-6" />
          </div>
        </div>

        {/* Resumen de Asignaturas del Semestre */}
        <div className="pt-3 border-t border-uct-border space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-uct-text-secondary">
            <span>{grades.termName}</span>
            <span className="font-semibold text-uct-base-text">
              {grades.courses.length} asignaturas inscritas
            </span>
          </div>

          {/* Mini chips con calificaciones parciales */}
          {grades.courses.length === 0 ? (
            <p className="text-xs text-uct-text-secondary py-2 text-center">
              Sin asignaturas registradas este período.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 pt-1 md:grid-cols-2 lg:grid-cols-1">
              {grades.courses.map((course) => (
                <div
                  key={course.courseCode}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-uct-bg/60 border border-uct-border/50 text-xs"
                >
                  <span className="font-medium text-uct-base-text wrap-anywhere leading-snug pr-2">
                    {course.courseName}
                  </span>
                  <span className="font-bold tabular-nums text-uct-primary-text shrink-0">
                    {course.average !== undefined ? course.average.toFixed(1) : (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Sin nota</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
