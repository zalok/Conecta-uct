import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import { cn } from '@/lib/utils';
import { academicLoad, academicProgress } from './academic-progress';
import type { useMallaPlanner } from './use-malla-planner';

export function AcademicSummary({ planner }: { planner: ReturnType<typeof useMallaPlanner> }) {
  const stats = academicProgress(planner.state, planner.options, semesters, prerequisites, planner.route, demoStudent.finalGrades);
  const load = academicLoad(stats.load.total);
  const metrics = [
    { label: 'Avance', value: `${stats.percent}%`, detail: `${stats.passed} de ${stats.total} ramos` },
    { label: 'Egreso', value: `${stats.partial ? '≥' : ''}${(stats.remaining / 2).toLocaleString('es-CL', { maximumFractionDigits: 1 })}`, detail: `${stats.remaining === 2 ? 'año' : 'años'}${stats.partial ? ' · parcial' : ' restantes'}` },
    { label: 'Carga académica', value: `${stats.load.total}/30`, unit: 'SCT', detail: stats.load.partial ? 'Créditos conocidos' : null, badge: true },
  ];

  return <section aria-label="Calculadora de progreso académico" className="max-w-lg">
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {metrics.map((metric) => <div key={metric.label} className="relative aspect-square min-h-0 min-w-0 rounded-xl bg-uct-card shadow-sm">
        <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)_1.5rem_2rem] gap-1 p-2 sm:grid-rows-[minmax(0,1fr)_2rem_2rem] sm:p-3">
        <dt className="self-start text-xs sm:text-sm font-medium leading-tight text-uct-text-secondary">{metric.label}</dt>
        <dd className="contents">
          <span className="flex items-baseline gap-x-1 text-xl font-bold leading-6 tabular-nums text-uct-base-text sm:text-2xl sm:leading-8">{metric.value}{metric.unit && <span className="text-xs font-medium">{metric.unit}</span>}</span>
          <span className="flex flex-col items-start gap-1 text-xs text-uct-text-secondary">
            {metric.badge && <span className="flex w-fit max-w-full items-center gap-1 rounded-full bg-uct-primary-light px-1.5 py-0.5 text-xs font-semibold leading-none text-uct-base-text"><span aria-hidden className={cn('size-2 shrink-0 rounded-full', load.color)} />{load.label}</span>}
            {metric.detail && <span className="font-normal leading-snug">{metric.detail}</span>}
          </span>
        </dd>
        </div>
      </div>)}
    </dl>
  </section>;
}
