"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { MdCalendarToday, MdDeleteOutline, MdSchool } from "react-icons/md";
import { WEEKDAYS } from "@/features/horarios/schedule";
import { getEnrichedGradesFromProgram } from "@/features/notas/grade-adapter";
import { formatSantiagoDateTime } from "@/lib/date-format";
import {
  clearOfflineSnapshot,
  getOfflineSnapshotCache,
  getOfflineSnapshotServer,
  subscribeOfflineSnapshot,
} from "@/lib/offline-snapshot";
import { cn } from "@/lib/utils";
import type { WeeklyScheduleClass } from "@/types/schedule";

type OfflineTab = "horarios" | "notas";

const TAB_OPTIONS: readonly { id: OfflineTab; label: string }[] = [
  { id: "horarios", label: "Horarios" },
  { id: "notas", label: "Notas" },
];

export function OfflineSnapshotViewer() {
  const snapshot = useSyncExternalStore(
    subscribeOfflineSnapshot,
    getOfflineSnapshotCache,
    getOfflineSnapshotServer,
  );
  const [selectedRegistration, setSelectedRegistration] = useState("");
  const [activeTab, setActiveTab] = useState<OfflineTab>("horarios");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const clearTriggerRef = useRef<HTMLButtonElement>(null);
  const cancelClearRef = useRef<HTMLButtonElement>(null);
  const emptySectionRef = useRef<HTMLElement>(null);

  function handleRequestClear() {
    setConfirmingClear(true);
    window.requestAnimationFrame(() => cancelClearRef.current?.focus());
  }

  function handleCancelClear() {
    setConfirmingClear(false);
    window.requestAnimationFrame(() => clearTriggerRef.current?.focus());
  }

  function handleConfirmClear() {
    setConfirmingClear(false);
    clearOfflineSnapshot();
    setStatusMessage("Copia académica local eliminada.");
    window.requestAnimationFrame(() => emptySectionRef.current?.focus());
  }

  if (!snapshot || snapshot.programs.length === 0) {
    return (
      <div className="w-full max-w-xl">
        <p role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </p>
        <section
          ref={emptySectionRef}
          tabIndex={-1}
          aria-label="Copia académica local"
          className="w-full rounded-2xl border border-uct-border bg-uct-card p-5 text-sm text-uct-text-secondary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
        >
          <p className="font-semibold text-uct-base-text">Sin copia local disponible</p>
          <p className="mt-1 leading-relaxed">
            Cuando inicies sesión con conexión, aquí podrás consultar tus últimos horarios y notas aunque estés sin internet.
          </p>
        </section>
      </div>
    );
  }

  const program =
    snapshot.programs.find((item) => item.registration === selectedRegistration) ??
    snapshot.programs[0];

  const classesByDay = WEEKDAYS.slice(0, 6)
    .map((day) => {
      const items = (program.schedule?.classes ?? [])
        .filter((block) => block.dayOfWeek === day.value)
        .slice()
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      return { day, items };
    })
    .filter((group) => group.items.length > 0);

  const enrichedGrades = getEnrichedGradesFromProgram(program);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % TAB_OPTIONS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + TAB_OPTIONS.length) % TAB_OPTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TAB_OPTIONS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    tabRefs.current[nextIndex]?.focus();
    setActiveTab(TAB_OPTIONS[nextIndex].id);
  }

  return (
    <div className="w-full max-w-xl">
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
      <section
        aria-labelledby="offline-snapshot-heading"
        className="w-full space-y-4 rounded-2xl border border-uct-border bg-uct-card p-5 text-uct-base-text"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-uct-border pb-4">
          <div className="min-w-0 space-y-1">
            <span className="inline-flex items-center rounded-full bg-uct-primary-light px-2.5 py-0.5 text-xs font-semibold text-uct-base-text">
              Copia local — solo lectura
            </span>
            <h2
              id="offline-snapshot-heading"
              className="font-heading text-lg font-bold tracking-tight wrap-anywhere"
            >
              {snapshot.studentName ?? "Resumen académico guardado"}
            </h2>
            <p className="text-xs text-uct-text-secondary">
              Última sincronización: {formatSantiagoDateTime(snapshot.syncedAt)}
            </p>
          </div>

          {confirmingClear ? (
            <div
              role="group"
              aria-labelledby="offline-confirm-clear"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  handleCancelClear();
                }
              }}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-uct-border bg-uct-bg px-3 py-2"
            >
              <span id="offline-confirm-clear" className="text-xs font-semibold text-uct-base-text">
                ¿Borrar copia local?
              </span>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="inline-flex min-h-11 items-center rounded-lg border border-uct-danger-text/40 bg-uct-card px-3 text-xs font-semibold text-uct-danger-text transition-colors hover:bg-uct-danger-text/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer"
              >
                Sí, borrar
              </button>
              <button
                ref={cancelClearRef}
                type="button"
                onClick={handleCancelClear}
                className="inline-flex min-h-11 items-center rounded-lg border border-uct-border bg-uct-card px-3 text-xs font-semibold text-uct-base-text transition-colors hover:bg-uct-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              ref={clearTriggerRef}
              type="button"
              onClick={handleRequestClear}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-uct-border bg-uct-bg px-3 text-xs font-semibold text-uct-danger-text transition-colors hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer"
            >
              <MdDeleteOutline aria-hidden="true" className="size-4 shrink-0" />
              <span>Borrar copia local</span>
            </button>
          )}
        </div>

      {snapshot.programs.length > 1 ? (
        <div className="space-y-1.5">
          <label
            htmlFor="offline-program-select"
            className="block text-xs font-semibold text-uct-base-text"
          >
            Carrera
          </label>
          <select
            id="offline-program-select"
            value={program.registration}
            onChange={(event) => setSelectedRegistration(event.target.value)}
            className="min-h-11 w-full rounded-xl border border-uct-control-border bg-uct-bg px-3 text-sm text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"
          >
            {snapshot.programs.map((item) => (
              <option key={item.registration} value={item.registration}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="text-xs font-medium text-uct-text-secondary wrap-anywhere">
          {program.name}
        </p>
      )}

      <div
        role="tablist"
        aria-label="Datos disponibles sin conexión"
        className="grid grid-cols-2 gap-1 rounded-xl border border-uct-border bg-uct-bg p-1"
      >
        {TAB_OPTIONS.map((tab, index) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`offline-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={selected ? `offline-panel-${tab.id}` : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none",
                selected
                  ? "bg-uct-navy text-white"
                  : "text-uct-text-secondary hover:text-uct-base-text",
              )}
            >
              {tab.id === "horarios" ? (
                <MdCalendarToday aria-hidden="true" className="size-4 shrink-0" />
              ) : (
                <MdSchool aria-hidden="true" className="size-4 shrink-0" />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "horarios" ? (
        <div
          id="offline-panel-horarios"
          role="tabpanel"
          aria-labelledby="offline-tab-horarios"
          className="space-y-3"
        >
          {classesByDay.length === 0 ? (
            <p className="rounded-xl bg-uct-bg p-4 text-sm text-uct-text-secondary">
              No hay bloques de horario guardados para esta carrera.
            </p>
          ) : (
            classesByDay.map(({ day, items }) => (
              <div key={day.value} className="space-y-2">
                <h3 className="text-xs font-bold tracking-wide text-uct-text-secondary uppercase">
                  {day.name}
                </h3>
                <ul className="space-y-2">
                  {items.map((block, idx) => (
                    <ScheduleItemCard
                      key={`${block.courseCode}-${block.startTime}-${idx}`}
                      block={block}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      ) : (
        <div
          id="offline-panel-notas"
          role="tabpanel"
          aria-labelledby="offline-tab-notas"
          className="space-y-3"
        >
          {enrichedGrades.length === 0 ? (
            <p className="rounded-xl bg-uct-bg p-4 text-sm text-uct-text-secondary">
              No hay calificaciones guardadas para esta carrera.
            </p>
          ) : (
            <ul className="space-y-3">
              {enrichedGrades.map((course) => (
                <li
                  key={course.courseCode}
                  className="space-y-2 rounded-xl border border-uct-border bg-uct-bg p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-uct-base-text wrap-anywhere">
                        {course.courseName}
                      </p>
                      <p className="text-xs text-uct-text-secondary">
                        {course.courseCode}
                        {course.section ? ` · Sec. ${course.section}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-uct-card px-2.5 py-1 text-xs font-bold text-uct-base-text tabular-nums">
                      {typeof course.average === "number"
                        ? `Prom. ${course.average.toFixed(1)}`
                        : "Sin prom."}
                    </span>
                  </div>

                  {course.rawEvaluations.length > 0 && (
                    <ul className="space-y-1 border-t border-uct-border pt-2">
                      {course.rawEvaluations.map((ev, idx) => (
                        <li
                          key={`${course.courseCode}-ev-${idx}`}
                          className="flex items-center justify-between gap-2 text-xs text-uct-text-secondary"
                        >
                          <span className="min-w-0 wrap-anywhere leading-snug">
                            {ev.description || ev.type || `Evaluación ${idx + 1}`} ({ev.percentage}%)
                          </span>
                          <span className="shrink-0 font-semibold text-uct-base-text tabular-nums">
                            {typeof ev.grade === "number"
                              ? ev.grade.toFixed(1)
                              : ev.gradeText || "Pendiente"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      </section>
    </div>
  );
}

function ScheduleItemCard({ block }: { block: WeeklyScheduleClass }) {
  const locationParts = [block.room, block.building, block.campus]
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <li className="rounded-xl border border-uct-border bg-uct-bg p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-uct-primary-text tabular-nums dark:text-uct-on-navy-muted">
          {block.startTime} – {block.endTime}
        </span>
        <span className="text-xs font-medium text-uct-text-secondary">
          {block.courseCode}
        </span>
      </div>
      <p className="mt-1 text-sm font-semibold text-uct-base-text wrap-anywhere">
        {block.courseName}
      </p>
      {locationParts.length > 0 && (
        <p className="mt-0.5 text-xs text-uct-text-secondary wrap-anywhere">
          {locationParts.join(" · ")}
        </p>
      )}
    </li>
  );
}
