"use client";

import Link from 'next/link';
import {
  MdPlace,
  MdEventAvailable,
  MdEventBusy,
  MdArrowForward,
  MdCalendarMonth,
  MdOpenInNew,
} from 'react-icons/md';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface FacultyCardProps {
  docente: Docente;
  bloques: BloqueHorario[];
  onSelectDocente: (docente: Docente) => void;
  onOpenCalendarModal?: (docente: Docente) => void;
}

export function FacultyCard({
  docente,
  bloques,
  onSelectDocente,
  onOpenCalendarModal,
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
    <div className="p-4 rounded-xl bg-uct-card border border-uct-border shadow-xs hover:border-uct-primary/30 transition-all flex flex-col justify-between gap-3">
      {/* Cabecera con Avatar */}
      <div className="flex items-start gap-3">
        <div
          className={`size-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
            isJefatura
              ? 'bg-uct-primary text-white shadow-xs'
              : 'bg-uct-primary/10 text-uct-primary'
          }`}
        >
          {iniciales}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-xs px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                isJefatura
                  ? 'bg-uct-primary/10 text-uct-primary'
                  : 'bg-uct-border/40 text-uct-text-secondary'
              }`}
            >
              {docente.cargo}
            </span>
          </div>

          <h3 className="font-heading font-bold text-base text-uct-base-text mt-1 leading-snug">
            {docente.nombre}
          </h3>

          <p className="text-xs text-uct-text-muted mt-0.5 truncate">
            {docente.unidadAcademica}
          </p>
        </div>
      </div>

      {/* Ubicación física con deep-link a Campus */}
      <div className="p-2.5 rounded-lg bg-uct-bg border border-uct-border text-xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-uct-text-secondary truncate">
          <MdPlace className="size-3.5 text-uct-primary shrink-0" />
          <span className="truncate">{docente.ubicacion}</span>
        </div>
        {docente.buildingId && (
          <Link
            href={`/campus?building=${docente.buildingId}`}
            className="text-xs text-uct-primary font-semibold hover:underline shrink-0"
          >
            Ver en mapa ↗
          </Link>
        )}
      </div>

      {/* Banner / Acceso directo a Google Workspace Calendar si está configurado */}
      {docente.googleCalendarUrl && (
        <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/25 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-blue-900 dark:text-blue-300 font-semibold truncate">
            <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">Citas en vivo de Workspace</span>
          </div>
          <button
            type="button"
            onClick={() => onOpenCalendarModal?.(docente)}
            className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shrink-0 transition-all active:scale-95 flex items-center gap-1 shadow-xs"
          >
            <span>Ver citas</span>
            <MdOpenInNew className="size-3" />
          </button>
        </div>
      )}

      {/* Áreas de atención */}
      <div className="flex flex-wrap gap-1">
        {docente.areas.map((area) => (
          <span
            key={area}
            className="text-xs px-2 py-0.5 rounded-md bg-uct-border/30 text-uct-text-muted"
          >
            {area}
          </span>
        ))}
      </div>

      {/* Footer y botón de agendar */}
      <div className="pt-2 border-t border-uct-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-xs">
          {hasBloques ? (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <MdEventAvailable className="size-3.5" />
              {bloques.length} {bloques.length === 1 ? 'bloque' : 'bloques'}
            </span>
          ) : (
            <span className="text-amber-800 dark:text-amber-300 font-medium flex items-center gap-1">
              <MdEventBusy className="size-3.5" />
              Sin bloques activos
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectDocente(docente)}
          className="px-3 py-1.5 rounded-lg bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1 shadow-xs"
        >
          <span>Agendar hora</span>
          <MdArrowForward className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
