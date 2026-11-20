"use client";

import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdLockOutline, MdClose, MdSchool } from 'react-icons/md';
import { Chip } from '@/components/ui/chip';
import { mentionLabels } from '@/mocks/malla-prerequisites.mock';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import type { Course } from '@/types/malla';

import { catalog, type MallaData } from './malla-data';
import { courseRelations } from './next-semester';
import { MallaDisclosure } from './malla-disclosure';

const describe = (code: string) => `${code} · ${catalog.find((course) => course.code === code)?.name ?? code}`;

export function CourseDetail({ course, planner, onClose }: {
  course: Course;
  planner: MallaData;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const closing = useRef(false);
  useEffect(() => {
    // Abrir después del montaje activa el estado inicial de transición de Base UI.
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const { state, options } = planner;
  const rule = planner.requirements[course.code];
  const dependents = courseRelations(course.code, state, options, semesters, planner.requirements);
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const grade = demoStudent.finalGrades?.[course.code];
  const isPending = (code: string) => state.progress[code] !== 'approved';
  const mentionRequirements = state.mention ? rule?.byMention?.[state.mention] ?? [] : [];
  const pending = [...new Set([...(rule?.allOf ?? []), ...mentionRequirements])].filter(isPending);
  const alternatives = rule?.anyOf?.every(isPending) ? rule.anyOf : [];
  const missingMention = Boolean(rule?.byMention && !state.mention);

  function requirementsList(codes: string[]) {
    return <ul className="space-y-2">{codes.map((code) => (
      <li key={code} className="flex items-start gap-2 text-sm">
        <MdLockOutline aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>{describe(code)}<span className="block text-xs text-uct-text-secondary">{state.progress[code] === 'taking' ? 'En curso' : 'Aún debes aprobarlo'}</span></span>
      </li>
    ))}</ul>;
  }
  return <Dialog.Root open={open} onOpenChange={(next) => { closing.current = !next; setOpen(next); }} onOpenChangeComplete={(isOpen) => { if (!isOpen && closing.current) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog malla-course-dialog fixed top-1/2 left-1/2 z-modal flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-uct-card text-uct-base-text outline-none">
        <div className="malla-dialog-header">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary"><MdSchool aria-hidden className="size-6" /></span>
            <div className="min-w-0">
              <Dialog.Title className="font-heading text-xl font-bold leading-snug wrap-break-word">{course.name}</Dialog.Title>
              <Dialog.Description render={<div />} className="mt-2 flex flex-wrap items-center gap-2 text-sm text-uct-text-secondary">
                <span>{course.code} · {credits ?? 'Por confirmar'} créditos</span>
                {grade !== undefined && (
                  <Chip variant={grade < 4.0 ? 'danger' : 'success'} className="font-bold tabular-nums">
                    <span className="sr-only">Nota </span>{grade.toFixed(1)}
                  </Chip>
                )}
              </Dialog.Description>
            </div>
          </div>
          <Dialog.Close aria-label="Cerrar detalle" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
        </div>
        <div className="malla-dialog-body space-y-5">
          <section className="space-y-3">
            <h3 className="font-heading text-base font-bold">Asignaturas Pendientes:</h3>
            {rule == null ? <p className="text-sm">Requisitos por confirmar.</p> : <>
              {rule.mention && <p className="text-sm">Mención {mentionLabels[rule.mention]}.</p>}
              {rule.throughSemester && <p className="text-sm">El requisito incluye todos los ramos hasta el semestre {rule.throughSemester}{rule.byMention ? ', incluidos los de tu mención' : ''}.</p>}
              {pending.length > 0 && (rule.throughSemester ? <MallaDisclosure title="Ver asignaturas pendientes">{requirementsList(pending)}</MallaDisclosure> : requirementsList(pending))}
              {alternatives.length > 0 && <><p className="text-sm">Aprueba al menos uno:</p>{requirementsList(alternatives)}</>}
              {missingMention && <p className="text-sm">Falta confirmar tu mención.</p>}
              {!pending.length && !alternatives.length && !missingMention && <p className="text-sm">Sin asignaturas pendientes.</p>}
            </>}
          </section>
          {dependents.length > 0 && (
            <MallaDisclosure title="Asignaturas que habilita este ramo" className={dependents.length > 4 ? 'malla-long-dependents' : undefined}>
              <ul className="space-y-2">
                {dependents.map(({ code, kind, label }) => (
                  <li key={code}>
                    {describe(code)}
                    {kind !== 'other-term' && <span className="block text-xs text-uct-text-secondary">{label}</span>}
                  </li>
                ))}
              </ul>
            </MallaDisclosure>
          )}
          {course.credits === null && <p className="text-sm text-uct-text-secondary">Créditos por confirmar.</p>}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
