"use client";

import Link from 'next/link';
import {
  MdPlace,
  MdEventAvailable,
  MdEventBusy,
  MdArrowForward,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface FacultyCardProps {
  docente: Docente;
  bloques: BloqueHorario[];
  isLoadingSlots?: boolean;
  isSelected?: boolean;
  triggerRef?: (el: HTMLButtonElement | null) => void;
  onSelectDocente: (docente: Docente) => void;
}

export function FacultyCard({
  docente,
  bloques,
  isLoadingSlots = false,
  isSelected = false,
  triggerRef,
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
    <article
      className={cn(
        'p-4 rounded-2xl border shadow-xs hover:border-uct-primary/40 hover:shadow-sm transition-colors motion-reduce:transition-none flex flex-col justify-between gap-3.5',
        isSelected
          ? 'border-uct-primary bg-uct-primary-light/25 ring-1 ring-uct-primary/25'
          : 'bg-uct-card border-uct-border'
      )}
    >
      {/* Cabecera con Avatar Monograma M3 */}
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className={cn(
            'size-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 select-none',
            isJefatura
              ? 'bg-uct-primary text-white shadow-xs'
              : 'bg-uct-primary/10 text-uct-primary-text'
          )}
        >
          {iniciales}
        </div>

        <div className="flex-1 min-w-0">
          <span
            className={cn(
              'inline-block text-xs px-2 py-0.5 rounded-md font-bold uppercase tracking-wider',
              isJefatura
                ? 'bg-uct-primary/10 text-uct-primary-text'
                : 'bg-uct-border/40 text-uct-text-secondary'
            )}
          >
            {docente.cargo}
          </span>

          <h2 className="font-heading font-bold text-base text-uct-base-text mt-1 leading-snug">
            {docente.nombre}
          </h2>

          <p className="text-xs text-uct-text-secondary mt-0.5 truncate">
            {docente.unidadAcademica}
          </p>
        </div>
      </div>

      {/* Ubicación física con deep-link a Campus */}
      <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border text-xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-uct-text-secondary truncate">
          <MdPlace className="size-4 text-uct-primary-text shrink-0" aria-hidden="true" />
          <span className="truncate">{docente.ubicacion}</span>
        </div>
        {docente.buildingId && (
          <Link
            href={`/campus?building=${docente.buildingId}`}
            className="min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-uct-primary-text font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary shrink-0"
            aria-label={`Ver en mapa ubicación de ${docente.nombre}`}
          >
            <span>Ver en mapa</span>
            <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>

      {/* Áreas de atención - Assist Chips */}
      {docente.areas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Áreas de especialidad">
          {docente.areas.map((area) => (
            <li
              key={area}
              className="text-xs px-2.5 py-1 rounded-lg bg-uct-border/30 text-uct-text-secondary font-medium"
            >
              {area}
            </li>
          ))}
        </ul>
      )}

      {/* Footer y botón de agendar - WCAG 2.2 touch target >= 44px */}
      <div className="pt-2 border-t border-uct-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-xs">
          {isLoadingSlots && !hasBloques ? (
            <div
              role="status"
              aria-label="Verificando disponibilidad de horarios"
              className="flex items-center gap-1.5 text-xs text-uct-text-secondary"
              suppressHydrationWarning
            >
              <div className="size-4 rounded-full bg-uct-primary-light animate-pulse motion-reduce:animate-none shrink-0" aria-hidden="true" />
              <div className="h-3.5 w-24 rounded-md bg-uct-primary-light animate-pulse motion-reduce:animate-none" aria-hidden="true" />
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
          ref={triggerRef}
          type="button"
          onClick={() => onSelectDocente(docente)}
          aria-pressed={isSelected}
          aria-label={`Agendar hora con ${docente.nombre}`}
          className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
        >
          <span>Agendar hora</span>
          <MdArrowForward className="size-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
