"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { MdFilterList, MdOutlineClass } from "react-icons/md";
import { useSession } from "@/components/app/session-provider";
import { cn } from "@/lib/utils";
import { getEnrichedGradesFromProgram, getTermGradesFromProgram } from "./grade-adapter";
import { GradesSummary } from "./components/grades-summary";
import { CourseGradeCard } from "./components/course-grade-card";

const semesterOptions = [
  { value: "all", label: "Todos" },
  { value: 1, label: "Sem. 1" },
  { value: 2, label: "Sem. 2" },
] as const;

type SemesterValue = (typeof semesterOptions)[number]["value"];

export function NotasView() {
  const { academics } = useSession();
  const [selectedRegistration, setSelectedRegistration] = useState("");
  const [semesterFilter, setSemesterFilter] = useState<SemesterValue>("all");
  const [filterAnnouncement, setFilterAnnouncement] = useState("");
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const program =
    academics.programs.find((p) => p.registration === selectedRegistration) ??
    academics.programs[0];

  const enrichedCourses = getEnrichedGradesFromProgram(program);
  const termGrades = getTermGradesFromProgram(program);

  function countForFilter(value: SemesterValue) {
    return enrichedCourses.filter((course) => {
      if (value === "all") return true;
      const rawMatch = program?.grades?.find((g) => g.code === course.courseCode);
      return rawMatch?.semester === value;
    }).length;
  }

  function selectSemester(value: SemesterValue, label: string) {
    setSemesterFilter(value);
    const count = countForFilter(value);
    setFilterAnnouncement(
      `Filtro ${label}: ${count} ${count === 1 ? "asignatura encontrada" : "asignaturas encontradas"}.`,
    );
  }

  function handleRadioKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % semesterOptions.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + semesterOptions.length) % semesterOptions.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = semesterOptions.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const target = semesterOptions[nextIndex];
    radioRefs.current[nextIndex]?.focus();
    selectSemester(target.value, target.label);
  }

  // Filtro por semestre
  const filteredCourses = enrichedCourses.filter((course) => {
    if (semesterFilter === "all") return true;
    const rawMatch = program?.grades?.find((g) => g.code === course.courseCode);
    return rawMatch?.semester === semesterFilter;
  });

  const activeIndex = semesterOptions.findIndex((o) => o.value === semesterFilter);

  return (
    <div className="space-y-5 duration-300 ease-out motion-safe:animate-in motion-safe:fade-in-50 motion-safe:slide-in-from-right-4">
      {/* Cabecera de Página y Selector de Carrera */}
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight wrap-anywhere">
            Mis Notas
          </h1>
          <p className="text-xs text-uct-text-secondary mt-1 leading-relaxed">
            Consulta tus calificaciones parciales, ponderaciones y asistencia del período académico.
          </p>
        </div>

        {academics.programs.length > 1 ? (
          <div className="space-y-1.5 md:w-80 md:shrink-0">
            <label htmlFor="notas-program" className="block text-xs font-semibold text-uct-base-text">
              Carrera
            </label>
            <select
              id="notas-program"
              value={program?.registration}
              onChange={(e) => setSelectedRegistration(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-uct-control-border bg-uct-card px-3 text-sm text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
            >
              {academics.programs.map((p) => (
                <option key={p.registration} value={p.registration}>
                  {p.name} · Plan {p.plan}
                </option>
              ))}
            </select>
          </div>
        ) : (
          program && (
            <div className="px-3.5 py-2.5 rounded-xl bg-uct-card border border-uct-border flex flex-wrap items-center justify-between gap-2 text-xs md:shrink-0">
              <span className="font-semibold text-uct-base-text wrap-anywhere">{program.name}</span>
              <span className="text-uct-text-secondary font-mono tabular-nums">Plan {program.plan}</span>
            </div>
          )
        )}
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-20">
          <GradesSummary termGrades={termGrades} courses={enrichedCourses} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-8">
          {/* Barra de Filtros por Semestre (M3 Connected Button Group) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 lg:pt-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-uct-text-secondary">
              <MdFilterList aria-hidden="true" className="size-4 text-uct-primary-text" />
              <span id="notas-filter-label">Filtrar período:</span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="notas-filter-label"
              className="flex items-center gap-1 bg-uct-card border border-uct-border rounded-xl p-1"
            >
              {semesterOptions.map(({ value, label }, index) => {
                const selected = semesterFilter === value;
                return (
                  <button
                    key={String(value)}
                    ref={(el) => {
                      radioRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={index === activeIndex ? 0 : -1}
                    onClick={() => selectSemester(value, label)}
                    onKeyDown={(e) => handleRadioKeyDown(e, index)}
                    className={cn(
                      "min-h-11 px-3.5 rounded-lg text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none",
                      selected
                        ? "bg-uct-primary text-white font-semibold shadow-xs"
                        : "font-medium text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/5",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {filterAnnouncement}
          </p>

          {/* Lista de Asignaturas con Calificaciones */}
          {filteredCourses.length === 0 ? (
            <section className="bg-uct-card border border-uct-border rounded-2xl p-8 text-center space-y-2 shadow-sm">
              <MdOutlineClass aria-hidden="true" className="size-8 text-uct-text-secondary mx-auto" />
              <h2 className="font-heading font-bold text-base text-uct-base-text">
                Sin asignaturas encontradas
              </h2>
              <p className="text-xs text-uct-text-secondary">
                No hay calificaciones registradas para el filtro seleccionado.
              </p>
            </section>
          ) : (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="font-heading text-sm font-semibold text-uct-base-text">
                  Asignaturas registradas ({filteredCourses.length})
                </h2>
                <span className="text-xs text-uct-text-secondary">Toca para expandir detalle</span>
              </div>

              <div className="space-y-3">
                {filteredCourses.map((course) => (
                  <CourseGradeCard key={course.courseCode} course={course} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
