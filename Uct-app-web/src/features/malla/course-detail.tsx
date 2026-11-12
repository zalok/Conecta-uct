"use client";

import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdCheckCircle, MdLockOutline, MdClose, MdSchool } from 'react-icons/md';
import { mentionLabels } from '@/mocks/malla-prerequisites.mock';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import type { Course } from '@/types/malla';

import { catalog, type MallaData } from './malla-data';
import { courseRelations, courseStatus, laterDependentCodes } from './next-semester';
import { MallaDisclosure } from './malla-disclosure';

const describe = (code: string) => `${code} · ${catalog.find((course) => course.code === code)?.name ?? code}`;

export function CourseDetail({ course, planner, viewedSemester, onClose }: {
  course: Course;
  planner: MallaData;
  viewedSemester: number;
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
  const status = courseStatus(course.code, state, options, semesters, planner.requirements);
  const rule = planner.requirements[course.code];
  const dependents = courseRelations(course.code, state, options, semesters, planner.requirements);
  const laterCount = laterDependentCodes(dependents, viewedSemester, semesters).length;
  const credits = planner.effectiveCatalog.find(({ code }) => code === course.code)!.credits;
  const progressLabels = { pending: 'Pendiente', approved: 'Aprobado', taking: 'En curso', failed: 'Reprobado' };
  function requirementsList(codes: string[]) {
    return <ul className="space-y-2">{codes.map((code) => {
      const passed = state.progress[code] === 'approved';
      const Icon = passed ? MdCheckCircle : MdLockOutline;
      return <li key={code} className="flex items-start gap-2 text-sm"><Icon aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{describe(code)}<span className="block text-xs text-uct-text-secondary">{passed ? 'Ya aprobado' : state.progress[code] === 'taking' ? 'En curso' : 'Aún debes aprobarlo'}</span></span></li>;
    })}</ul>;
  }
  return <Dialog.Root open={open} onOpenChange={(next) => { closing.current = !next; setOpen(next); }} onOpenChangeComplete={(isOpen) => { if (!isOpen && closing.current) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog malla-course-dialog fixed bottom-0 left-1/2 z-modal flex max-h-[90dvh] w-full max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-t-2xl bg-uct-card text-uct-base-text outline-none sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="malla-dialog-header">
          <div className="flex min-w-0 items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary"><MdSchool aria-hidden className="size-6" /></span><div className="min-w-0"><Dialog.Title className="font-heading text-xl font-bold leading-snug wrap-break-word">{course.name}</Dialog.Title><Dialog.Description className="mt-2 text-sm text-uct-text-secondary">{course.code} · {credits ?? 'Por confirmar'} créditos · {status.label}</Dialog.Description></div></div>
          <Dialog.Close aria-label="Cerrar detalle" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-uct-primary"><MdClose aria-hidden className="size-6" /></Dialog.Close>
        </div>
        <div className="malla-dialog-body space-y-5">
          <p className="text-sm text-uct-text-secondary">Estado registrado: {progressLabels[state.progress[course.code] ?? 'pending']}</p>
          {demoStudent.finalGrades?.[course.code] !== undefined && <p className="text-sm">Nota ficticia: <strong className="tabular-nums">{demoStudent.finalGrades[course.code].toFixed(1)}</strong> · aprobación desde 4.0 · máximo 7.0</p>}
          <section className="space-y-3">
            <h3 className="font-heading text-base font-bold">Para tomar este ramo</h3>
            {rule == null ? <p className="text-sm">Requisitos por confirmar.</p> : <>
              {rule.mention && <p className="text-sm">Mención {mentionLabels[rule.mention]}.</p>}
              {rule.throughSemester ? <>
                <p className="text-sm">Debes aprobar todos los ramos hasta el semestre {rule.throughSemester}{rule.byMention ? ', incluidos los de tu mención' : ''}.</p>
                <MallaDisclosure title="Ver requisitos">{requirementsList([...rule.allOf, ...(rule.byMention && state.mention ? rule.byMention[state.mention] : [])])}</MallaDisclosure>
              </> : rule.allOf.length > 0 && requirementsList(rule.allOf)}
              {Boolean(rule.anyOf?.length) && <><p className="text-sm">Aprueba al menos uno:</p>{requirementsList(rule.anyOf!)}</>}
              {!rule.throughSemester && rule.byMention && (state.mention ? requirementsList(rule.byMention[state.mention]) : <p className="text-sm">Falta confirmar tu mención.</p>)}
              {!rule.allOf.length && !rule.anyOf?.length && !rule.byMention && <p className="text-sm">Sin prerrequisitos.</p>}
            </>}
          </section>
          {laterCount > 0 && <p className="text-sm text-uct-text-secondary">Más adelante hay {laterCount} {laterCount === 1 ? 'ramo que depende' : 'ramos que dependen'} de este ramo.</p>}
          {dependents.length > 0 && <MallaDisclosure title={`Dependientes directos · ${dependents.length}`}><ul className="space-y-2 text-sm">{dependents.map((dependent) => <li key={dependent.code}>{describe(dependent.code)}<span className="block text-xs text-uct-text-secondary">{dependent.label}</span></li>)}</ul></MallaDisclosure>}
          {course.credits === null && <p className="text-sm text-uct-text-secondary">Créditos por confirmar.</p>}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
