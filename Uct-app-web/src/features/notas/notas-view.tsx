"use client";

import { useState } from "react";
import { MdGrade, MdFilterList, MdOutlineClass } from "react-icons/md";
import { useSession } from "@/components/app/session-provider";
import { getEnrichedGradesFromProgram, getTermGradesFromProgram } from "./grade-adapter";
import { GradesSummary } from "./components/grades-summary";
import { CourseGradeCard } from "./components/course-grade-card";

export function NotasView() {
  const { academics } = useSession();
  const [selectedRegistration, setSelectedRegistration] = useState("");
  const [semesterFilter, setSemesterFilter] = useState<number | "all">("all");

  const program =
    academics.programs.find((p) => p.registration === selectedRegistration) ??
    academics.programs[0];

  const enrichedCourses = getEnrichedGradesFromProgram(program);
  const termGrades = getTermGradesFromProgram(program);

  // Filtro por semestre
  const filteredCourses = enrichedCourses.filter((course) => {
    if (semesterFilter === "all") return true;
    const rawMatch = program?.grades?.find((g) => g.code === course.courseCode);
    return rawMatch?.semester === semesterFilter;
  });

  return (
    <div className="space-y-5 pb-28">
      {/* Cabecera de Página */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-uct-primary font-bold uppercase tracking-wider mb-1">
          <MdGrade className="w-4 h-4" />
          <span>Rendimiento Curricular</span>
        </div>
        <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight">
          Mis Notas
        </h1>
        <p className="text-xs text-uct-text-muted mt-0.5 leading-relaxed">
          Consulta tus calificaciones parciales, ponderaciones y asistencia del período académico.
        </p>
      </div>

      {/* Selector de Carrera (si tiene más de una) */}
      {academics.programs.length > 1 ? (
        <div className="space-y-1.5">
          <label htmlFor="notas-program" className="block text-xs font-semibold text-uct-base-text">
            Carrera
          </label>
          <select
            id="notas-program"
            value={program?.registration}
            onChange={(e) => setSelectedRegistration(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-uct-border bg-uct-card px-3 text-sm text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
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
          <div className="px-3 py-2 rounded-xl bg-uct-card border border-uct-border flex items-center justify-between text-xs">
            <span className="font-semibold text-uct-base-text">{program.name}</span>
            <span className="text-uct-text-muted font-mono">Plan {program.plan}</span>
          </div>
        )
      )}

      {/* Resumen de Calificaciones y Métricas */}
      <GradesSummary termGrades={termGrades} courses={enrichedCourses} />

      {/* Barra de Filtros por Semestre */}
      <div className="flex items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-uct-text-secondary">
          <MdFilterList className="w-4 h-4 text-uct-primary" />
          <span>Filtrar período:</span>
        </div>

        <div className="flex items-center gap-1 bg-uct-card border border-uct-border rounded-xl p-1">
          <button
            type="button"
            onClick={() => setSemesterFilter("all")}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              semesterFilter === "all"
                ? "bg-uct-primary text-white font-semibold shadow-xs"
                : "text-uct-text-secondary hover:text-uct-base-text"
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setSemesterFilter(1)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              semesterFilter === 1
                ? "bg-uct-primary text-white font-semibold shadow-xs"
                : "text-uct-text-secondary hover:text-uct-base-text"
            }`}
          >
            Sem. 1
          </button>
          <button
            type="button"
            onClick={() => setSemesterFilter(2)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              semesterFilter === 2
                ? "bg-uct-primary text-white font-semibold shadow-xs"
                : "text-uct-text-secondary hover:text-uct-base-text"
            }`}
          >
            Sem. 2
          </button>
        </div>
      </div>

      {/* Lista de Asignaturas con Calificaciones */}
      {filteredCourses.length === 0 ? (
        <section className="bg-uct-card border border-uct-border rounded-2xl p-8 text-center space-y-2 shadow-sm">
          <MdOutlineClass className="w-8 h-8 text-uct-text-muted mx-auto" />
          <h3 className="font-heading font-bold text-base text-uct-base-text">
            Sin asignaturas encontradas
          </h3>
          <p className="text-xs text-uct-text-secondary">
            No hay calificaciones registradas para el filtro seleccionado.
          </p>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs text-uct-text-secondary px-1">
            <span>Asignaturas registradas ({filteredCourses.length})</span>
            <span>Toca para expandir detalle</span>
          </div>

          <div className="space-y-3">
            {filteredCourses.map((course) => (
              <CourseGradeCard key={course.courseCode} course={course} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
