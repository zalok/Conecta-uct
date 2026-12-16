"use client";

import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdChevronRight, MdLockOutline, MdClose, MdSchool } from 'react-icons/md';
import { Chip } from '@/components/ui/chip';
import type { Course } from '@/types/malla';

import type { MallaData } from './malla-data';
import { mentionLabels } from './malla-prerequisites';
import { courseRelations, pendingAssignmentsLabel, pendingCourseRequirements } from './next-semester';
import { MallaDisclosure } from './malla-disclosure';

export function CourseDetail({ course, planner, pendingCodes, onClose }: {
  course: Course;
  planner: MallaData;
  pendingCodes?: string[];
  onClose: (selectedCode?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string>();
  const closing = useRef(false);
  useEffect(() => {
    // Abrir después del montaje activa el estado inicial de transición de Base UI.
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const { state, options } = planner;
  const isApproved = state.progress[course.code] === 'approved';
  const rule = planner.requirements[course.code];
  const dependents = courseRelations(course.code, state, options, planner.semesters, planner.requirements);
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const grade = planner.finalGrades?.[course.code];
  const describe = (code: string) => `${code} · ${planner.effectiveCatalog.find((course) => course.code === code)?.name ?? code}`;
  const requirements = pendingCourseRequirements(course.code, state, planner.requirements);
  const pending = pendingCodes ? requirements.required.filter((code) => pendingCodes.includes(code)) : requirements.required;
  const alternatives = pendingCodes ? requirements.alternatives.filter((code) => pendingCodes.includes(code)) : requirements.alternatives;
  const missingMention = Boolean(rule?.byMention && !state.mention);
  const dependentsTitle = 'Asignaturas que habilita este ramo';
  const dependentsList = dependents.length > 0 ? (
    <ul className="space-y-2">
      {dependents.map(({ code, kind, label }) => {
        const showLabel = isApproved ? state.progress[code] === 'approved' : kind !== 'other-term';
        return <li key={code}>
          {describe(code)}
          {showLabel && <span className="block text-xs text-uct-text-secondary">{label}</span>}
        </li>;
      })}
    </ul>
  ) : null;

  function requirementsList(codes: string[]) {
    return <ul className="space-y-2">{codes.map((code) => {
      const canLocate = pendingCodes?.includes(code) && planner.effectiveCatalog.some((item) => item.code === code);
      const description = <>
        <MdLockOutline aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span className="min-w-0 flex-1 wrap-anywhere">{describe(code)}{state.progress[code] === 'taking'
          ? <span className="block text-xs text-uct-text-secondary">En curso</span>
          : options.hasHistory && <span className="block text-xs text-uct-text-secondary">Aún debes aprobarlo</span>}</span>
      </>;
      return <li key={code} className="text-sm">
        {canLocate ? <Dialog.Close
          onClick={() => setSelectedCode(code)}
          className="flex min-h-11 w-full cursor-pointer items-start gap-2 rounded-lg border border-uct-border px-3 py-2 text-left hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-uct-primary"
        >
          {description}<MdChevronRight aria-hidden className="size-5 shrink-0" /><span className="sr-only">Ver en la malla</span>
        </Dialog.Close> : <div className="flex items-start gap-2">{description}</div>}
      </li>;
    })}</ul>;
  }
  return <Dialog.Root open={open} onOpenChange={(next) => { closing.current = !next; setOpen(next); }} onOpenChangeComplete={(isOpen) => { if (!isOpen && closing.current) onClose(selectedCode); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup finalFocus={!selectedCode} className="malla-dialog malla-course-dialog fixed top-1/2 left-1/2 z-modal flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-uct-card text-uct-base-text outline-none">
        <div className="malla-dialog-header">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary-text"><MdSchool aria-hidden className="size-6" /></span>
              <Dialog.Close aria-label="Cerrar detalle" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
            </div>
            <Dialog.Title className="wrap-anywhere text-balance font-heading text-xl font-bold leading-snug">{course.name}</Dialog.Title>
            <Dialog.Description render={<div />} className="mt-2 flex flex-wrap items-center gap-2 text-sm text-uct-text-secondary">
              <span className="min-w-0 wrap-anywhere">{course.code} · {credits ?? 'Por confirmar'} créditos</span>
              {grade !== undefined && (
                <Chip variant={grade < 4.0 ? 'danger' : 'success'} className="font-bold tabular-nums">
                  <span className="sr-only">Nota </span>{grade.toFixed(1)}
                </Chip>
              )}
            </Dialog.Description>
          </div>
        </div>
        <div className="malla-dialog-body space-y-5">
          {!isApproved && <section className="space-y-3">
            <h3 className="font-heading text-base font-bold">{pendingCodes ? pendingAssignmentsLabel(pendingCodes.length) : options.hasHistory ? 'Asignaturas pendientes' : 'Prerrequisitos'}</h3>
            {rule == null ? <p className="text-sm">Requisitos por confirmar.</p> : <>
              {rule.mention && <p className="text-sm">Mención {mentionLabels[rule.mention]}.</p>}
              {rule.throughSemester && <p className="text-sm">El requisito incluye todos los ramos hasta el semestre {rule.throughSemester}{rule.byMention ? ', incluidos los de tu mención' : ''}.</p>}
              {pending.length > 0 && (rule.throughSemester && !pendingCodes ? <MallaDisclosure title="Ver asignaturas requeridas">{requirementsList(pending)}</MallaDisclosure> : requirementsList(pending))}
              {alternatives.length > 0 && <><p className="text-sm">Aprueba al menos uno:</p>{requirementsList(alternatives)}</>}
              {missingMention && <p className="text-sm">Falta confirmar tu mención.</p>}
              {!pending.length && !alternatives.length && !missingMention && <p className="text-sm">{options.hasHistory ? 'Sin asignaturas pendientes.' : 'Sin prerrequisitos.'}</p>}
            </>}
          </section>}
          {isApproved ? (
            <section className="space-y-3 text-sm">
              <h3 className="font-heading text-base font-bold">{dependentsTitle}</h3>
              {dependentsList ?? <p className="text-uct-text-secondary">Este ramo no habilita otras asignaturas directamente.</p>}
            </section>
          ) : dependentsList && (
            <MallaDisclosure title={dependentsTitle} className={dependents.length > 4 ? 'malla-long-dependents' : undefined}>
              {dependentsList}
            </MallaDisclosure>
          )}
          {course.credits === null && <p className="text-sm text-uct-text-secondary">Créditos por confirmar.</p>}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
