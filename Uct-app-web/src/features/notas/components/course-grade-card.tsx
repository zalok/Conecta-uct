"use client";

import { useState } from "react";
import { MdPersonOutline, MdCheckCircleOutline, MdExpandMore, MdExpandLess, MdDateRange } from "react-icons/md";
import { Chip } from "@/components/ui/chip";
import type { EnrichedCourseGrade } from "../grade-adapter";

interface CourseGradeCardProps {
  course: EnrichedCourseGrade;
}

export function CourseGradeCard({ course }: CourseGradeCardProps) {
  const [isOpen, setIsOpen] = useState(true);

  const average = course.average;
  const hasEvaluations = course.rawEvaluations.length > 0;

  return (
    <article className="bg-uct-card border border-uct-border rounded-2xl shadow-sm overflow-hidden transition-colors">
      {/* Cabecera Principal */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 text-left flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer hover:bg-uct-bg/40 transition-colors"
        aria-expanded={isOpen}
      >
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold text-uct-primary">
              {course.courseCode}
            </span>
            {course.section && (
              <span className="text-(length:--uct-font-size-11) text-uct-text-muted">
                · Sec. {course.section}
              </span>
            )}
            <Chip
              variant={
                course.status === "aprobado"
                  ? "success"
                  : course.status === "reprobado"
                    ? "danger"
                    : "blue"
              }
              className="text-(length:--uct-font-size-10) py-0"
            >
              {course.status === "aprobado"
                ? "Aprobado"
                : course.status === "reprobado"
                  ? "Reprobado"
                  : "En curso"}
            </Chip>
          </div>

          <h3 className="font-heading font-bold text-base text-uct-base-text leading-snug line-clamp-2">
            {course.courseName}
          </h3>

          {/* Docente y Asistencia */}
          <div className="flex items-center gap-3 pt-1 text-xs text-uct-text-secondary flex-wrap">
            {course.teacherName && (
              <span className="inline-flex items-center gap-1 truncate max-w-[240px]">
                <MdPersonOutline className="w-3.5 h-3.5 text-uct-text-muted shrink-0" />
                <span className="truncate">{course.teacherName}</span>
              </span>
            )}

            {course.currentAttendance !== undefined ? (
              <span className="inline-flex items-center gap-1 font-medium">
                <MdCheckCircleOutline className="w-3.5 h-3.5 text-uct-success-text shrink-0" />
                <span className="tabular-nums">{course.currentAttendance}% asist.</span>
                {course.totalClasses ? (
                  <span className="text-uct-text-muted text-(length:--uct-font-size-11)">
                    ({course.attendedClasses}/{course.totalClasses})
                  </span>
                ) : null}
              </span>
            ) : null}
          </div>
        </div>

        {/* Promedio del Curso + Flecha */}
        <div className="flex items-center gap-3 shrink-0 self-center">
          <div className="text-right">
            <span className="block text-(length:--uct-font-size-10) text-uct-text-muted uppercase tracking-wider">
              Nota
            </span>
            <span
              className={`font-heading font-extrabold text-2xl tabular-nums ${
                average !== undefined
                  ? average >= 4.0
                    ? "text-uct-primary"
                    : "text-uct-danger-text"
                  : "text-uct-text-muted"
              }`}
            >
              {average !== undefined ? average.toFixed(1) : "—"}
            </span>
          </div>
          <div className="text-uct-text-muted">
            {isOpen ? <MdExpandLess className="w-5 h-5" /> : <MdExpandMore className="w-5 h-5" />}
          </div>
        </div>
      </button>

      {/* Detalle de Evaluaciones desplegable */}
      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-uct-border/60 space-y-2">
          <p className="text-(length:--uct-font-size-11) font-bold text-uct-text-secondary uppercase tracking-wider pt-2">
            Desglose de Calificaciones
          </p>

          {!hasEvaluations ? (
            <p className="text-xs text-uct-text-muted py-2 italic text-center">
              No hay evaluaciones calendarizadas para este curso aún.
            </p>
          ) : (
            <div className="space-y-1.5">
              {course.rawEvaluations.map((ev, idx) => {
                const hasGrade = typeof ev.grade === "number";
                return (
                  <div
                    key={`${course.courseCode}-ev-${idx}`}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-uct-base-text truncate">
                          {ev.description || ev.type || `Evaluación ${idx + 1}`}
                        </span>
                        {ev.type && ev.description !== ev.type && (
                          <span className="text-(length:--uct-font-size-10) text-uct-text-muted uppercase">
                            · {ev.type}
                          </span>
                        )}
                      </div>
                      {ev.date && (
                        <div className="flex items-center gap-1 text-(length:--uct-font-size-11) text-uct-text-muted">
                          <MdDateRange className="w-3 h-3 shrink-0" />
                          <span>{ev.date}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {ev.percentage ? (
                        <Chip variant="gold" className="text-(length:--uct-font-size-10) px-1.5 py-0 font-mono">
                          {ev.percentage}%
                        </Chip>
                      ) : null}

                      <div
                        className={`w-11 text-center font-heading font-bold text-sm tabular-nums py-1 rounded-lg ${
                          hasGrade
                            ? ev.grade! >= 4.0
                              ? "bg-uct-primary-light text-uct-primary"
                              : "bg-red-500/15 text-uct-danger-text"
                            : "bg-uct-border/40 text-uct-text-muted"
                        }`}
                      >
                        {hasGrade ? ev.gradeText || ev.grade!.toFixed(1) : "—"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
