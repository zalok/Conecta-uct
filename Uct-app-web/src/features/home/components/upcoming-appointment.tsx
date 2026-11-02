"use client";

import Link from 'next/link';
import { MdAccessTime, MdPerson, MdArrowForward, MdCheckCircle } from 'react-icons/md';
import { useAcademicAttention } from '@/features/atencion/hooks/use-academic-attention';

export function UpcomingAppointment() {
  const { solicitudes } = useAcademicAttention();

  if (solicitudes.length === 0) return null;

  const proxima = solicitudes[0];

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
          Atención Académica Agendada
        </h2>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">
          <MdCheckCircle className="size-3.5 text-emerald-600" />
          <span>Confirmada</span>
        </span>
      </div>

      <div className="p-4 rounded-2xl bg-uct-card border border-uct-border shadow-xs hover:border-uct-primary/30 transition-all space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0">
              <MdPerson className="size-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-uct-primary uppercase tracking-wider block">
                {proxima.docenteCargo}
              </span>
              <h3 className="font-heading font-bold text-sm text-uct-base-text leading-tight">
                {proxima.docenteNombre}
              </h3>
            </div>
          </div>

          <span className="text-xs px-2 py-0.5 rounded-md bg-uct-primary/10 text-uct-primary font-medium shrink-0">
            {proxima.modalidad}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border text-xs flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-semibold text-uct-base-text tabular-nums">
            <MdAccessTime className="size-3.5 text-uct-primary" />
            <span>{proxima.fechaTexto} · {proxima.horarioTexto}</span>
          </div>

          <Link
            href="/atencion"
            className="text-xs text-uct-primary font-bold hover:underline flex items-center gap-0.5"
          >
            <span>Ver citas</span>
            <MdArrowForward className="size-3.5" />
          </Link>
        </div>

        <p className="text-xs text-uct-text-muted italic truncate">
          &ldquo;{proxima.motivo}&rdquo;
        </p>
      </div>
    </section>
  );
}
