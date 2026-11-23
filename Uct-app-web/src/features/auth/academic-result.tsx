import type { PortalSession } from "./client";
import type { Ref } from "react";

export function AcademicResult({ session, headingRef }: { session: PortalSession; headingRef: Ref<HTMLHeadingElement> }) {
  const syncedAt = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.syncedAt));
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 ref={headingRef} tabIndex={-1} className="font-heading text-2xl font-bold text-uct-base-text outline-none">Tu cuenta está conectada</h1>
        <p className="break-all text-base text-uct-text-secondary">{session.user.email}</p>
        <p className="text-sm text-uct-text-secondary">Última sincronización: <time dateTime={session.syncedAt}>{syncedAt}</time></p>
      </div>
      {session.academics.programs.length === 0 && <p className="text-base text-uct-text-secondary">El portal no devolvió carreras asociadas a tu cuenta.</p>}
      {session.academics.programs.map(program => (
        <section key={program.registration} aria-label={program.name} className="space-y-5 border-t border-uct-border pt-5">
          <div className="space-y-1">
            <h2 className="font-heading text-xl font-bold text-uct-base-text">{program.name}</h2>
            <p className="text-sm text-uct-text-secondary">Situación: {program.status}</p>
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-base">
            {[["Registro", program.registration], ["Código de carrera", program.code], ["Plan", program.plan], ["Año de ingreso", program.admissionYear]].map(([label, value]) => (
              <div key={label} className="min-w-0"><dt className="text-sm text-uct-text-secondary">{label}</dt><dd className="break-words font-semibold tabular-nums text-uct-base-text">{value}</dd></div>
            ))}
          </dl>
          <div className="space-y-3">
            <h3 className="font-heading text-lg font-semibold text-uct-base-text">Asignaturas y asistencia</h3>
            <p className="text-sm leading-relaxed text-uct-text-secondary">Información del período devuelto por el portal{session.academics.academicYear ? ` (${session.academics.academicYear})` : ""}.</p>
            {[1, 2].map(semester => {
              const courses = program.courses.filter(course => course.semester === semester);
              return <details key={semester} className="rounded-xl border border-uct-border">
                <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold text-uct-base-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">Semestre {semester} · {courses.length} asignaturas</summary>
                <div className="space-y-3 px-4 pb-4">
                  {courses.length === 0 && <p className="text-sm text-uct-text-secondary">No hay asignaturas informadas para este semestre.</p>}
                  {courses.map(course => <details key={course.code} className="border-t border-uct-border">
                    <summary className="min-h-12 cursor-pointer py-3 text-base text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary"><span className="font-semibold">{course.name}</span><span className="ml-2 text-sm text-uct-text-secondary">{course.code}</span></summary>
                    {course.attendance.length === 0 && <p className="pb-3 text-sm text-uct-text-secondary">Sin información de asistencia.</p>}
                    {course.attendance.map((table, index) => table.rows.length === 0
                      ? <p key={index} className="pb-3 text-sm text-uct-text-secondary">Sin registros en la tabla de asistencia {index + 1}.</p>
                      : <div key={index} className="mb-4 max-w-full overflow-x-auto rounded-lg border border-uct-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary" role="region" aria-label={`Asistencia de ${course.name}, tabla ${index + 1}`} tabIndex={0}>
                        <table className="w-full text-left text-sm"><caption className="px-3 py-2 text-left font-semibold text-uct-base-text">Asistencia · {course.code}{course.attendance.length > 1 ? ` · Tabla ${index + 1}` : ""}</caption>
                          <thead className="bg-uct-primary-light text-uct-base-text"><tr>{table.columns.map((column, cell) => <th key={cell} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">{column}</th>)}</tr></thead>
                          <tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex} className="border-t border-uct-border">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-3 py-2 tabular-nums text-uct-base-text">{cell}</td>)}</tr>)}</tbody>
                        </table>
                      </div>)}
                  </details>)}
                </div>
              </details>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
