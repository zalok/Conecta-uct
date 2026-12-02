"use client";

import { useState, useMemo, useRef, type Ref } from 'react';
import {
  MdEventBusy,
  MdAccessTime,
  MdPlace,
  MdVideocam,
  MdArrowBack,
  MdCalendarMonth,
  MdCheck,
  MdClose,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import { getNextRadioIndex } from '../radio-keyboard';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface ScheduleSlotPickerProps {
  docente: Docente;
  bloques: BloqueHorario[];
  isLoadingGoogleSlots?: boolean;
  containerRef?: Ref<HTMLDivElement>;
  onSelectSlot: (bloque: BloqueHorario) => void;
  onBack: () => void;
}

export function ScheduleSlotPicker({
  docente,
  bloques,
  isLoadingGoogleSlots = false,
  containerRef,
  onSelectSlot,
  onBack,
}: ScheduleSlotPickerProps) {
  const [selectedBloqueId, setSelectedBloqueId] = useState<string | null>(null);
  const dateRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Agrupar bloques disponibles por fechaTexto preservando orden cronológico
  const bloquesPorFecha = useMemo(() => {
    return bloques.reduce<Record<string, BloqueHorario[]>>((acc, bloque) => {
      if (!acc[bloque.fechaTexto]) acc[bloque.fechaTexto] = [];
      acc[bloque.fechaTexto].push(bloque);
      return acc;
    }, {});
  }, [bloques]);

  const fechasDisponibles = useMemo(
    () => Object.keys(bloquesPorFecha),
    [bloquesPorFecha]
  );

  // Fecha activa seleccionada (si no está seleccionada o ya no existe, usa la primera disponible)
  const [selectedFecha, setSelectedFecha] = useState<string>('');
  const activeFecha = fechasDisponibles.includes(selectedFecha)
    ? selectedFecha
    : fechasDisponibles[0] || '';

  if (isLoadingGoogleSlots && bloques.length === 0) {
    return (
      <div
        ref={containerRef}
        tabIndex={-1}
        role="status"
        className="space-y-4 focus:outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
        aria-busy="true"
        aria-label="Cargando horarios disponibles"
      >
        <span className="sr-only">
          Cargando horarios disponibles de {docente.nombre}…
        </span>
        {/* Cabecera Volver Skeleton */}
        <div className="flex items-center justify-between">
          <div className="h-9 w-32 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
          <div className="h-6 w-36 rounded-full bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
        </div>

        {/* Cabecera Docente Skeleton */}
        <div className="p-4 rounded-2xl bg-uct-card border border-uct-border flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-uct-primary-light animate-pulse motion-reduce:animate-none shrink-0" />
          <div className="flex-1 space-y-2 min-w-0">
            <div className="h-4 w-44 rounded-md bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-3 w-56 rounded-md bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none" />
          </div>
        </div>

        {/* Píldoras de Fecha Skeleton */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-4 w-32 rounded-md bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-3 w-20 rounded-md bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="flex gap-2 overflow-x-hidden">
            <div className="h-14 w-32 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none shrink-0" />
            <div className="h-14 w-32 rounded-xl bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none shrink-0" />
            <div className="h-14 w-32 rounded-xl bg-uct-primary-light/50 animate-pulse motion-reduce:animate-none shrink-0" />
          </div>
        </div>

        {/* Matriz de Horas Skeleton */}
        <div className="space-y-2.5 pt-1 border-t border-uct-border/60">
          <div className="flex items-center justify-between">
            <div className="h-4 w-36 rounded-md bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-3 w-28 rounded-md bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2">
            <div className="h-12 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-12 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-12 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
            <div className="h-12 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
          </div>
        </div>

        {/* Botón Acción Skeleton */}
        <div className="pt-2">
          <div className="h-12 w-full rounded-xl bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  // Caso Borde: Sin horarios disponibles
  if (bloques.length === 0) {
    return (
      <div
        ref={containerRef}
        tabIndex={-1}
        className="p-6 rounded-2xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-4 focus:outline-none motion-safe:animate-in motion-safe:fade-in"
      >
        <div className="size-12 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-center justify-center">
          <MdEventBusy className="size-6" aria-hidden="true" />
        </div>

        <div className="space-y-1">
          <h2 className="font-heading font-bold text-base text-uct-base-text">
            Sin horarios disponibles
          </h2>
          <p className="text-xs text-uct-text-secondary max-w-xs leading-relaxed">
            {docente.nombre} no tiene bloques publicados en este momento.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors flex items-center gap-2 cursor-pointer"
        >
          <MdArrowBack className="size-4" aria-hidden="true" />
          <span>Volver al directorio</span>
        </button>
      </div>
    );
  }

  const selectedBloque = bloques.find((b) => b.id === selectedBloqueId);
  const slotsDeFechaActiva = bloquesPorFecha[activeFecha] || [];
  const modalidadGlobal = slotsDeFechaActiva[0]?.modalidad || 'Presencial';
  const duracionGlobal = slotsDeFechaActiva[0]?.duracionMinutos || 30;

  // Iniciales para el avatar compacto
  const iniciales = docente.nombre
    .replace(/(Dr\.|Dra\.|Mg\.|Prof\.)/g, '')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('');

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="space-y-4 focus:outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
    >
      {/* Botón Volver y Paso */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al directorio de docentes"
          className="lg:hidden min-h-11 px-3 -ml-2 rounded-xl text-xs font-semibold text-uct-text-secondary hover:text-uct-primary-text hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <MdArrowBack className="size-4" aria-hidden="true" />
          <span>Volver a búsqueda</span>
        </button>

        <span className="text-xs font-semibold text-uct-primary-text bg-uct-primary/10 px-2.5 py-1 rounded-full">
          Paso 1 de 2: Elegir Bloque
        </span>

        <button
          type="button"
          onClick={onBack}
          aria-label="Cerrar horarios del docente"
          className="hidden lg:inline-flex size-11 -mr-2 items-center justify-center rounded-xl text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
        >
          <MdClose className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Cabecera Docente M3 Card */}
      <div className="p-3.5 rounded-2xl bg-uct-card border border-uct-border flex items-center gap-3 shadow-xs">
        <div
          aria-hidden="true"
          className="size-11 rounded-2xl bg-uct-primary/10 text-uct-primary-text font-bold text-xs flex items-center justify-center shrink-0 select-none"
        >
          {iniciales}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-heading font-bold text-sm text-uct-base-text truncate">
              {docente.nombre}
            </h2>
            {docente.googleCalendarUrl && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 flex items-center gap-1 shrink-0">
                <MdCalendarMonth className="size-3" aria-hidden="true" />
                Google Calendar
              </span>
            )}
          </div>
          <p className="text-xs text-uct-text-secondary truncate mt-0.5">
            {docente.cargo} · {docente.unidadAcademica}
          </p>
        </div>
      </div>

      {/* Selector de Fechas Horizontal (M3 Radio Group) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-uct-text-secondary uppercase tracking-wider">
            1. Selecciona la Fecha
          </span>
          <span className="text-uct-text-secondary tabular-nums">
            {fechasDisponibles.length} {fechasDisponibles.length === 1 ? 'día disponible' : 'días disponibles'}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Seleccionar fecha de atención"
          className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x scrollbar-none"
        >
          {fechasDisponibles.map((fecha, index) => {
            const count = bloquesPorFecha[fecha]?.length || 0;
            const isSelected = activeFecha === fecha;
            const activeDateIndex = Math.max(0, fechasDisponibles.indexOf(activeFecha));

            return (
              <button
                key={fecha}
                ref={(el) => {
                  dateRadioRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={index === activeDateIndex ? 0 : -1}
                aria-label={`${fecha}, ${count} ${count === 1 ? 'horario disponible' : 'horarios disponibles'}`}
                onClick={() => {
                  setSelectedFecha(fecha);
                  setSelectedBloqueId(null);
                }}
                onKeyDown={(event) => {
                  const nextIndex = getNextRadioIndex(event.key, index, fechasDisponibles.length);
                  if (nextIndex === null) return;
                  event.preventDefault();
                  setSelectedFecha(fechasDisponibles[nextIndex]);
                  setSelectedBloqueId(null);
                  dateRadioRefs.current[nextIndex]?.focus();
                }}
                className={cn(
                  'min-h-12 py-2 px-3.5 rounded-xl border text-left shrink-0 transition-colors snap-start flex flex-col justify-center min-w-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
                  isSelected
                    ? 'bg-uct-primary text-white border-uct-primary shadow-xs'
                    : 'bg-uct-card text-uct-base-text border-uct-border hover:border-uct-primary/40'
                )}
              >
                <span className="text-xs font-bold leading-tight truncate">
                  {fecha}
                </span>
                <span
                  className={cn(
                    'text-xs font-medium mt-0.5 tabular-nums',
                    isSelected ? 'text-white' : 'text-uct-text-secondary'
                  )}
                >
                  {count} {count === 1 ? 'horario' : 'horarios'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selector de Horarios en Matriz Responsiva */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-uct-border/60">
          <span className="font-bold text-uct-text-secondary uppercase tracking-wider">
            2. Horas para {activeFecha}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-uct-text-secondary font-medium">
            <span className="flex items-center gap-1">
              {modalidadGlobal === 'Presencial' ? (
                <MdPlace className="size-3.5 text-uct-primary-text" aria-hidden="true" />
              ) : (
                <MdVideocam className="size-3.5 text-emerald-600" aria-hidden="true" />
              )}
              {modalidadGlobal}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{duracionGlobal} min</span>
          </div>
        </div>

        <div
          role="group"
          aria-label={`Horarios disponibles para ${activeFecha}`}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2"
        >
          {slotsDeFechaActiva.map((bloque) => {
            const isSelected = selectedBloqueId === bloque.id;

            return (
              <button
                key={bloque.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Horario de ${bloque.inicio} a ${bloque.fin} horas, ${isSelected ? 'seleccionado' : 'disponible'}`}
                onClick={() => setSelectedBloqueId(bloque.id)}
                className={cn(
                  'min-h-12 px-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
                  isSelected
                    ? 'border-uct-primary bg-uct-primary/10 ring-2 ring-uct-primary/30 shadow-xs'
                    : 'border-uct-border bg-uct-card hover:border-uct-primary/40'
                )}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs text-uct-base-text tabular-nums min-w-0">
                  <MdAccessTime
                    className={cn(
                      'size-4 shrink-0',
                      isSelected ? 'text-uct-primary-text' : 'text-uct-text-secondary'
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {bloque.inicio} - {bloque.fin}
                  </span>
                </div>

                {isSelected ? (
                  <div className="size-5 rounded-full bg-uct-primary text-white flex items-center justify-center shrink-0" aria-hidden="true">
                    <MdCheck className="size-3.5" />
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-uct-text-secondary uppercase shrink-0">
                    Libre
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Botón de acción con texto contextual dinámico */}
      <div className="pt-2">
        <button
          type="button"
          disabled={!selectedBloque}
          onClick={() => {
            if (selectedBloque) onSelectSlot(selectedBloque);
          }}
          className={cn(
            'w-full min-h-12 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
            selectedBloque
              ? 'bg-uct-primary text-white hover:opacity-95 active:scale-98 cursor-pointer'
              : 'bg-uct-border/50 text-uct-text-secondary cursor-not-allowed'
          )}
        >
          {selectedBloque ? (
            <span>
              Continuar con {selectedBloque.fechaTexto} · {selectedBloque.inicio} hrs →
            </span>
          ) : (
            <span>Selecciona un horario para continuar</span>
          )}
        </button>
      </div>
    </div>
  );
}
