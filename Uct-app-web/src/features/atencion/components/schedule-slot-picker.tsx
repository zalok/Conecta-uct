"use client";

import { useState } from 'react';
import { MdEventBusy, MdAccessTime, MdPlace, MdVideocam, MdArrowBack } from 'react-icons/md';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface ScheduleSlotPickerProps {
  docente: Docente;
  bloques: BloqueHorario[];
  onSelectSlot: (bloque: BloqueHorario) => void;
  onBack: () => void;
}

export function ScheduleSlotPicker({
  docente,
  bloques,
  onSelectSlot,
  onBack,
}: ScheduleSlotPickerProps) {
  const [selectedBloqueId, setSelectedBloqueId] = useState<string | null>(null);

  // Caso Borde D2 Anexo D: Sin horarios disponibles
  if (bloques.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-4">
        <div className="size-14 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-center justify-center">
          <MdEventBusy className="size-7" />
        </div>

        <div>
          <h3 className="font-heading font-bold text-lg text-uct-base-text">
            Sin horarios disponibles
          </h3>
          <p className="text-xs text-uct-text-muted mt-1.5 max-w-sm leading-relaxed">
            {docente.nombre} ({docente.cargo}) no tiene bloques de atención publicados en este periodo. No es posible registrar una cita en este momento.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-2"
        >
          <MdArrowBack className="size-4" />
          Volver al directorio docente
        </button>
      </div>
    );
  }

  // Agrupar bloques por fecha
  const bloquesPorFecha = bloques.reduce<Record<string, BloqueHorario[]>>((acc, bloque) => {
    if (!acc[bloque.fechaTexto]) acc[bloque.fechaTexto] = [];
    acc[bloque.fechaTexto].push(bloque);
    return acc;
  }, {});

  const selectedBloque = bloques.find((b) => b.id === selectedBloqueId);

  return (
    <div className="space-y-4">
      {/* Botón Volver y Docente */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-medium text-uct-text-muted hover:text-uct-primary flex items-center gap-1 transition-colors"
        >
          <MdArrowBack className="size-4" />
          Volver a búsqueda
        </button>
        <span className="text-xs text-uct-text-muted font-medium">
          Paso 1 de 2: Elegir Bloque
        </span>
      </div>

      <div className="p-3.5 rounded-xl bg-uct-primary/5 border border-uct-primary/15">
        <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
          Docente Seleccionado
        </span>
        <h3 className="font-heading font-bold text-base text-uct-base-text mt-0.5">
          {docente.nombre}
        </h3>
        <p className="text-xs text-uct-text-muted">
          {docente.cargo} · {docente.unidadAcademica}
        </p>
      </div>

      {/* Lista de bloques agrupados por fecha */}
      <div className="space-y-4">
        {Object.entries(bloquesPorFecha).map(([fechaTexto, items]) => (
          <div key={fechaTexto} className="space-y-2">
            <h4 className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider">
              {fechaTexto}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {items.map((bloque) => {
                const isSelected = selectedBloqueId === bloque.id;
                const isPresencial = bloque.modalidad === 'Presencial';

                return (
                  <button
                    key={bloque.id}
                    type="button"
                    onClick={() => setSelectedBloqueId(bloque.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-uct-primary bg-uct-primary/10 ring-2 ring-uct-primary/20 shadow-xs'
                        : 'border-uct-border bg-uct-card hover:border-uct-primary/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-uct-base-text tabular-nums">
                        <MdAccessTime className="size-4 text-uct-primary" />
                        <span>{bloque.inicio} - {bloque.fin} hrs</span>
                      </div>
                      <span className="text-xs text-uct-text-muted mt-0.5 block">
                        Duración: {bloque.duracionMinutos} min
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-md font-semibold flex items-center gap-1 ${
                          isPresencial
                            ? 'bg-uct-primary/10 text-uct-primary'
                            : 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        {isPresencial ? (
                          <>
                            <MdPlace className="size-3" />
                            Presencial
                          </>
                        ) : (
                          <>
                            <MdVideocam className="size-3" />
                            Virtual
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Botón de continuar a ingresar motivo */}
      <div className="pt-2">
        <button
          type="button"
          disabled={!selectedBloque}
          onClick={() => {
            if (selectedBloque) onSelectSlot(selectedBloque);
          }}
          className={`w-full h-11 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-sm ${
            selectedBloque
              ? 'bg-uct-primary text-white hover:opacity-90 active:scale-98'
              : 'bg-uct-border/60 text-uct-text-muted cursor-not-allowed'
          }`}
        >
          {selectedBloque ? 'Continuar: Ingresar Motivo →' : 'Selecciona un horario para continuar'}
        </button>
      </div>
    </div>
  );
}
