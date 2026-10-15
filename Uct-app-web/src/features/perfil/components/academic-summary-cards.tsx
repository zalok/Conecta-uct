"use client";

import Link from 'next/link';
import { MdTrendingUp, MdSchool, MdTimeline, MdArrowForward } from 'react-icons/md';
import type { User } from '@/types/user';

interface AcademicSummaryCardsProps {
  user: User;
}

export function AcademicSummaryCards({ user }: AcademicSummaryCardsProps) {
  const percentAdvance = Math.round((user.approvedCourses / user.totalCourses) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold font-heading text-uct-base-text uppercase tracking-wider">
          Rendimiento y Avance
        </h3>
        <Link
          href="/malla"
          className="text-xs font-bold text-uct-primary hover:underline flex items-center gap-0.5"
        >
          <span>Ver Malla</span>
          <MdArrowForward className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {/* Avance Curricular */}
        <Link
          href="/malla"
          className="p-3.5 rounded-2xl bg-uct-card border border-uct-border shadow-2xs hover:border-uct-primary/40 transition-all flex flex-col justify-between group active:scale-98"
        >
          <div className="flex items-center justify-between text-uct-primary">
            <MdTrendingUp className="size-5" />
            <span className="text-xs font-bold font-mono text-uct-primary">
              {percentAdvance}%
            </span>
          </div>

          <div className="mt-2">
            <span className="font-heading font-black text-lg text-uct-base-text leading-tight block tabular-nums">
              {user.approvedCourses}/{user.totalCourses}
            </span>
            <span className="text-xs text-uct-text-muted block mt-0.5 leading-tight">
              Ramos Aprobados
            </span>
          </div>

          <div className="w-full bg-uct-bg rounded-full h-1.5 mt-2.5 overflow-hidden">
            <div
              className="bg-uct-primary h-full rounded-full transition-all"
              style={{ width: `${percentAdvance}%` }}
            />
          </div>
        </Link>

        {/* PPA */}
        <div className="p-3.5 rounded-2xl bg-uct-card border border-uct-border shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-uct-accent-text">
            <MdSchool className="size-5 text-uct-accent" />
            <span className="text-xs font-bold px-1.5 py-0.2 rounded-md bg-uct-accent/15 text-uct-accent-text">
              PPA
            </span>
          </div>

          <div className="mt-2">
            <span className="font-heading font-black text-2xl text-uct-base-text leading-tight block tabular-nums">
              {user.gpa.toFixed(1)}
            </span>
            <span className="text-xs text-uct-text-muted block mt-0.5 leading-tight">
              Promedio General
            </span>
          </div>

          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-2 block">
            Rendimiento alto
          </span>
        </div>

        {/* Nivel / Semestre */}
        <div className="p-3.5 rounded-2xl bg-uct-card border border-uct-border shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-uct-primary">
            <MdTimeline className="size-5" />
            <span className="text-xs font-semibold text-uct-text-muted">
              Año {Math.ceil(user.currentSemester / 2)}
            </span>
          </div>

          <div className="mt-2">
            <span className="font-heading font-black text-2xl text-uct-base-text leading-tight block tabular-nums">
              {user.currentSemester}°
            </span>
            <span className="text-xs text-uct-text-muted block mt-0.5 leading-tight">
              Semestre Actual
            </span>
          </div>

          <span className="text-xs text-uct-text-secondary font-medium mt-2 block tabular-nums">
            {user.approvedCredits} SCT
          </span>
        </div>
      </div>
    </div>
  );
}
