import Link from "next/link";

interface SemesterSummaryProps {
  termAverage?: number;
  todayClassesCount: number;
}

export function SemesterSummary({
  termAverage = 5.8,
  todayClassesCount,
}: SemesterSummaryProps) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
        Resumen del Semestre
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/notas"
          className="p-5 bg-uct-card rounded-xl border border-uct-border shadow-sm flex flex-col items-center justify-center text-center space-y-1 hover:border-uct-primary/40 transition-colors"
        >
          <span className="text-3xl font-extrabold tabular-nums text-uct-primary font-heading">
            {termAverage.toFixed(1)}
          </span>
          <span className="text-xs font-medium text-uct-text-secondary">
            Promedio General
          </span>
        </Link>

        <Link
          href="/horarios"
          className="p-5 bg-uct-card rounded-xl border border-uct-border shadow-sm flex flex-col items-center justify-center text-center space-y-1 hover:border-uct-primary/40 transition-colors"
        >
          <span className="text-3xl font-extrabold tabular-nums text-uct-base-text font-heading">
            {todayClassesCount}
          </span>
          <span className="text-xs font-medium text-uct-text-secondary">
            Asignaturas Hoy
          </span>
        </Link>
      </div>
    </section>
  );
}
