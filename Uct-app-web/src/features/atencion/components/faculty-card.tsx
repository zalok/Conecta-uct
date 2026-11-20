"use client";

import Link from 'next/link';
import {
  MdPlace,
  MdEventAvailable,
  MdEventBusy,
  MdArrowForward,
} from 'react-icons/md';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface FacultyCardProps {
  docente: Docente;
  bloques: BloqueHorario[];
  isLoadingSlots?: boolean;
  onSelectDocente: (docente: Docente) => void;
}

export function FacultyCard({
  docente,
  bloques,
  isLoadingSlots = false,
  onSelectDocente,
}: FacultyCardProps) {
  const isJefatura = docente.cargo === 'Jefatura de Carrera';
  const hasBloques = bloques.length > 0;

  // Iniciales del docente
  const iniciales = docente.nombre
    .replace(/(Dr\.|Dra\.|Mg\.|Prof\.)/g, '')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('');

  return (
    <article className="p-4 rounded-2xl bg-uct-card border border-uct-border shadow-xs hover:border-uct-primary/40 hover:shadow-sm transition-all flex flex-col justify-between gap-3.5">
      {/* Cabecera con Avatar Monograma M3 */}
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className={`size-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 select-none ${
            isJefatura
              ? 'bg-uct-primary text-white shadow-xs'
              : 'bg-uct-primary/10 text-uct-primary'
          }`}
        >
          {iniciales}
        </div>

        <div className="flex-1 min-w-0">
          <span
            className={`inline-block text-[11px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
              isJefatura
                ? 'bg-uct-primary/10 text-uct-primary'
                : 'bg-uct-border/40 text-uct-text-secondary'
            }`}
          >
            {docente.cargo}
          </span>

          <h3 className="font-heading font-bold text-base text-uct-base-text mt-1 leading-snug">
            {docente.nombre}
          </h3>

          <p className="text-xs text-uct-text-muted mt-0.5 truncate">
            {docente.unidadAcademica}
          </p>
        </div>
      </div>

      {/* Ubicación física con deep-link a Campus */}
      <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border text-xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-uct-text-secondary truncate">
          <MdPlace className="size-4 text-uct-primary shrink-0" aria-hidden="true" />
          <span className="truncate">{docente.ubicacion}</span>
        </div>
        {docente.buildingId && (
          <Link
            href={`/campus?building=${docente.buildingId}`}
            className="min-h-[36px] inline-flex items-center px-2 py-1 rounded-lg text-xs text-uct-primary font-semibold hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-uct-primary shrink-0"
            aria-label={`Ver ubicación de ${docente.nombre} en el mapa del campus`}
          >
            Ver en mapa ↗
          </Link>
        )}
      </div>

      {/* Áreas de atención - Assist Chips */}
      {docente.areas.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Áreas de especialidad">
          {docente.areas.map((area) => (
            <span
              key={area}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-uct-border/30 text-uct-text-muted font-medium"
            >
              {area}
            </span>
          ))}
        </div>
      )}

      {/* Footer y botón de agendar - WCAG 2.2 touch target >= 44px */}
      <div className="pt-2 border-t border-uct-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-xs">
          {isLoadingSlots && !hasBloques ? (
            <div
              role="status"
              aria-label="Verificando disponibilidad de horarios"
              className="flex items-center gap-1.5 text-xs text-uct-text-muted"
              suppressHydrationWarning
            >
              <div className="size-4 rounded-full bg-uct-border/50 animate-pulse shrink-0" aria-hidden="true" />
              <div className="h-3.5 w-24 rounded-md bg-uct-border/50 animate-pulse" aria-hidden="true" />
              <span className="sr-only">Verificando disponibilidad de horarios</span>
            </div>
          ) : hasBloques ? (
            <span
              suppressHydrationWarning
              className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5"
            >
              <MdEventAvailable className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>
                {bloques.length} {bloques.length === 1 ? 'bloque disponible' : 'bloques disponibles'}
              </span>
            </span>
          ) : (
            <span
              suppressHydrationWarning
              className="text-amber-800 dark:text-amber-300 font-medium flex items-center gap-1.5"
            >
              <MdEventBusy className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Sin bloques activos</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectDocente(docente)}
          aria-label={`Agendar consulta con ${docente.nombre}`}
          className="h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-uct-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 transition-all flex items-center gap-1.5 shadow-xs shrink-0"
        >
          <span>Agendar hora</span>
          <MdArrowForward className="size-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
