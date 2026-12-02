"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePrefersReducedMotion } from "@/components/theme-provider";
import { MdPersonOutline, MdCheckCircleOutline, MdExpandMore, MdDateRange } from "react-icons/md";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import type { EnrichedCourseGrade } from "../grade-adapter";

interface CourseGradeCardProps {
  course: EnrichedCourseGrade;
}

export function CourseGradeCard({ course }: CourseGradeCardProps) {
  const [isOpen, setIsOpen] = useState(true);
  const panelId = useId();
  const reducedMotion = usePrefersReducedMotion();

  const average = course.average;
  const hasEvaluations = course.rawEvaluations.length > 0;

  return (
    <article className="bg-uct-card border border-uct-border rounded-2xl shadow-sm overflow-hidden transition-colors motion-reduce:transition-none">
      {/* Cabecera Principal */}
      <h3 className="m-0">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls={isOpen ? panelId : undefined}
          className="w-full p-4 text-left flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary cursor-pointer hover:bg-uct-bg/40 transition-colors motion-reduce:transition-none"
        >
          <span className="block space-y-1 min-w-0 flex-1">
            <span className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-semibold text-uct-primary-text">
                {course.courseCode}
              </span>
              {course.section && (
                <span className="text-xs text-uct-text-secondary">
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
              >
                {course.status === "aprobado"
                  ? "Aprobado"
                  : course.status === "reprobado"
                    ? "Reprobado"
                    : "En curso"}
              </Chip>
            </span>

            <span className="block font-heading font-bold text-base text-uct-base-text leading-snug line-clamp-2">
              {course.courseName}
            </span>

            {/* Docente y Asistencia */}
            <span className="flex items-center gap-3 pt-1 text-xs text-uct-text-secondary flex-wrap">
              {course.teacherName && (
                <span className="inline-flex items-center gap-1 truncate max-w-full sm:max-w-xs">
                  <MdPersonOutline aria-hidden="true" className="size-3.5 text-uct-text-secondary shrink-0" />
                  <span className="truncate">{course.teacherName}</span>
                </span>
              )}

              {course.currentAttendance !== undefined ? (
                <span className="inline-flex items-center gap-1 font-medium">
                  <MdCheckCircleOutline aria-hidden="true" className="size-3.5 text-uct-success-text shrink-0" />
                  <span className="tabular-nums">{course.currentAttendance}% asist.</span>
                  {course.totalClasses ? (
                    <span className="text-uct-text-secondary text-xs">
                      ({course.attendedClasses}/{course.totalClasses})
                    </span>
                  ) : null}
                </span>
              ) : null}
            </span>
          </span>

          {/* Promedio del Curso + Flecha */}
          <span className="flex items-center gap-3 shrink-0 self-center">
            <span className="block text-right">
              <span className="block text-xs text-uct-text-secondary font-medium uppercase tracking-wider">
                Nota
              </span>
              <span
                className={`font-heading font-extrabold text-2xl tabular-nums ${
                  average !== undefined
                    ? average >= 4.0
                      ? "text-uct-primary-text"
                      : "text-uct-danger-text"
                    : "text-uct-text-secondary"
                }`}
              >
                {average !== undefined ? average.toFixed(1) : (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Sin nota</span>
                  </>
                )}
              </span>
            </span>
            <span aria-hidden="true" className="block text-uct-text-secondary">
              <MdExpandMore
                className={cn(
                  "size-5 transition-transform duration-200 motion-reduce:transition-none",
                  isOpen && "rotate-180",
                )}
              />
            </span>
          </span>
        </button>
      </h3>

      {/* Detalle de Evaluaciones desplegable */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="evaluations"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            className="overflow-hidden"
          >
            <div id={panelId} className="px-4 pb-4 pt-1 border-t border-uct-border/60 space-y-2">
              <p className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider pt-2">
                Desglose de Calificaciones
              </p>

              {!hasEvaluations ? (
                <p className="text-xs text-uct-text-secondary py-2 italic text-center">
                  No hay evaluaciones calendarizadas para este curso aún.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {course.rawEvaluations.map((ev, idx) => {
                    const hasGrade = typeof ev.grade === "number";
                    return (
                      <div
                        key={`${course.courseCode}-ev-${idx}`}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-uct-bg/60 border border-uct-border/50 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0 pr-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-uct-base-text wrap-anywhere leading-snug">
                              {ev.description || ev.type || `Evaluación ${idx + 1}`}
                            </span>
                            {ev.type && ev.description !== ev.type && (
                              <span className="text-xs text-uct-text-secondary uppercase">
                                · {ev.type}
                              </span>
                            )}
                          </div>
                          {ev.date && (
                            <div className="flex items-center gap-1 text-xs text-uct-text-secondary">
                              <MdDateRange aria-hidden="true" className="size-3.5 shrink-0" />
                              <span>{ev.date}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {ev.percentage ? (
                            <Chip variant="gold" className="px-2 font-mono tabular-nums">
                              {ev.percentage}%
                            </Chip>
                          ) : null}

                          <div
                            className={`min-w-11 px-1.5 text-center font-heading font-bold text-sm tabular-nums py-1 rounded-lg ${
                              hasGrade
                                ? ev.grade! >= 4.0
                                  ? "bg-uct-primary-light text-uct-navy dark:text-uct-base-text"
                                  : "bg-uct-danger-text/15 text-uct-danger-text"
                                : "bg-uct-border/50 text-uct-text-secondary"
                            }`}
                          >
                            {hasGrade ? (ev.gradeText || ev.grade!.toFixed(1)) : (
                              <>
                                <span aria-hidden="true">—</span>
                                <span className="sr-only">Sin nota</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
