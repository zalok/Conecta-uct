"use client";

import { useState } from 'react';
import {
  MdClose,
  MdCheckCircle,
  MdEdit,
  MdShield,
  MdAccessTime,
  MdPlace,
  MdCalendarMonth,
  MdOpenInNew,
} from 'react-icons/md';
import { sugerenciasMotivosUCT } from '@/mocks/atencion.mock';
import { SimulationBadge } from './simulation-badge';
import type { Docente, BloqueHorario } from '@/types/atencion';

interface RequestModalProps {
  docente: Docente;
  bloque: BloqueHorario;
  onConfirm: (motivo: string) => void;
  onCancel: () => void;
  onOpenCalendarModal?: () => void;
}

export function RequestModal({
  docente,
  bloque,
  onConfirm,
  onCancel,
  onOpenCalendarModal,
}: RequestModalProps) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (motivo.trim().length < 8) {
      setError('Por favor describe el motivo de la atención (mínimo 8 caracteres).');
      return;
    }
    setError(null);
    onConfirm(motivo);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-modal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-uct-card rounded-t-2xl sm:rounded-2xl border border-uct-border shadow-2xl max-h-9/10 overflow-y-auto flex flex-col">
        {/* Cabecera del modal */}
        <div className="sticky top-0 z-10 bg-uct-card/95 backdrop-blur-md px-5 py-4 border-b border-uct-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-lg bg-uct-primary/10 text-uct-primary flex items-center justify-center">
              <MdEdit className="size-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-uct-primary uppercase tracking-wider block">
                Paso 2 de 2 · Motivo de Atención
              </span>
              <h3 className="font-heading font-bold text-lg text-uct-base-text leading-tight">
                Confirmar Solicitud de Cita
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/5 transition-colors"
            aria-label="Cancelar solicitud"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 flex-1">
          {/* Badge de simulación visible obligatorio */}
          <div className="flex items-center justify-between">
            <SimulationBadge size="md" />
            <span className="text-xs text-uct-text-muted">Prototipo local</span>
          </div>

          {/* Resumen del bloque seleccionado */}
          <div className="p-3.5 rounded-xl bg-uct-bg border border-uct-border space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-uct-base-text text-sm">
                {docente.nombre}
              </span>
              <span className="font-medium text-uct-primary">
                {docente.cargo}
              </span>
            </div>

            <div className="flex items-center gap-3 text-uct-text-secondary pt-1 border-t border-uct-border">
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                <MdAccessTime className="size-3.5 text-uct-primary" />
                {bloque.fechaTexto} ({bloque.inicio} - {bloque.fin} hrs)
              </span>
              <span className="flex items-center gap-1">
                <MdPlace className="size-3.5 text-uct-primary" />
                {bloque.modalidad}
              </span>
            </div>
          </div>

          {/* Opción directa a Google Workspace Calendar si está disponible */}
          {docente.googleCalendarUrl && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between gap-2 text-xs text-blue-900 dark:text-blue-300">
              <div className="flex items-center gap-1.5 font-medium">
                <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>¿Prefieres agendar en Google Workspace?</span>
              </div>
              {onOpenCalendarModal ? (
                <button
                  type="button"
                  onClick={onOpenCalendarModal}
                  className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shrink-0 flex items-center gap-1 shadow-xs transition-all active:scale-95"
                >
                  <span>Ver citas</span>
                  <MdOpenInNew className="size-3" />
                </button>
              ) : (
                <a
                  href={docente.googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shrink-0 flex items-center gap-1 shadow-xs transition-all active:scale-95"
                >
                  <span>Abrir agenda</span>
                  <MdOpenInNew className="size-3" />
                </a>
              )}
            </div>
          )}

          {/* Input de motivo */}
          <div className="space-y-1.5">
            <label
              htmlFor="motivo-textarea"
              className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider flex items-center justify-between"
            >
              <span>Motivo o Consulta Académica *</span>
              <span className="text-uct-text-muted normal-case font-normal">
                {motivo.length}/200 caracteres
              </span>
            </label>
            <textarea
              id="motivo-textarea"
              rows={3}
              maxLength={200}
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Describe brevemente la duda, certamen a revisar o temática..."
              className={`w-full p-3 rounded-xl bg-uct-bg border text-xs text-uct-base-text placeholder:text-uct-text-muted focus:outline-none focus:ring-2 focus:ring-uct-primary transition-all ${
                error ? 'border-red-500' : 'border-uct-border'
              }`}
            />
            {error && (
              <p className="text-xs text-red-500 font-medium">
                {error}
              </p>
            )}
          </div>

          {/* Sugerencias rápidas de motivos */}
          <div className="space-y-1.5">
            <span className="text-xs text-uct-text-muted font-medium block">
              Sugerencias rápidas:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {sugerenciasMotivosUCT.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    setMotivo(sug);
                    if (error) setError(null);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-uct-primary/5 hover:bg-uct-primary/15 text-uct-primary font-medium border border-uct-primary/10 transition-colors text-left"
                >
                  + {sug}
                </button>
              ))}
            </div>
          </div>

          {/* Aviso normativo de simulación */}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2 leading-relaxed">
            <MdShield className="size-4 shrink-0 mt-0.5" />
            <p>
              Esta solicitud se guarda localmente en este navegador. Al no contar con integración institucional activa, no se envía correo al profesor.
            </p>
          </div>

          {/* Botones de acción */}
          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 h-11 rounded-xl border border-uct-border bg-uct-card text-uct-base-text font-medium text-xs hover:bg-uct-primary/5 active:scale-98 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl bg-uct-primary text-white font-medium text-xs hover:opacity-90 active:scale-98 transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <MdCheckCircle className="size-4" />
              <span>Registrar Solicitud</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
