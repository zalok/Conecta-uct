"use client";

import { useState } from 'react';
import {
  MdClose,
  MdCheckCircle,
  MdEdit,
  MdAccessTime,
  MdPlace,
} from 'react-icons/md';
import { sugerenciasMotivosUCT } from '@/mocks/atencion.mock';
import type { Docente, BloqueHorario } from '@/types/atencion';
import type { ProfileUser } from '@/features/perfil/profile';

interface RequestModalProps {
  docente: Docente;
  bloque: BloqueHorario;
  student?: ProfileUser;
  isSubmitting?: boolean;
  onConfirm: (motivo: string) => void | Promise<void>;
  onCancel: () => void;
}

export function RequestModal({
  docente,
  bloque,
  student,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: RequestModalProps) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (motivo.trim().length < 8) {
      setError('Por favor describe el motivo de la atención (mínimo 8 caracteres).');
      return;
    }
    setError(null);
    void onConfirm(motivo);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg bg-uct-card rounded-t-2xl sm:rounded-2xl border border-uct-border shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col">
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

          {/* Datos del estudiante solicitante */}
          {student && (
            <div className="p-3 rounded-xl bg-uct-bg border border-uct-border space-y-1 text-xs">
              <span className="text-(length:--uct-font-size-10) font-bold text-uct-primary uppercase tracking-wider block">
                Estudiante Solicitante
              </span>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-uct-base-text">{student.name}</span>
                <span className="text-uct-text-muted tabular-nums">{student.rut}</span>
              </div>
              <div className="text-uct-text-muted text-(length:--uct-font-size-11) truncate">
                {student.program} · {student.email}
              </div>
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

          {/* Botones de acción */}
          <div className="pt-2 flex gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="flex-1 h-11 rounded-xl border border-uct-border bg-uct-card text-uct-base-text font-medium text-xs hover:bg-uct-primary/5 active:scale-98 transition-all disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 h-11 rounded-xl bg-uct-primary text-white font-medium text-xs hover:opacity-90 active:scale-98 transition-all flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-80"
            >
              {isSubmitting ? (
                <>
                  <div className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Agendando en Google Calendar...</span>
                </>
              ) : (
                <>
                  <MdCheckCircle className="size-4" />
                  <span>Confirmar y Agendar</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
