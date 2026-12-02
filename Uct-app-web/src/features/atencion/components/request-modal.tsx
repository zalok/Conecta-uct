"use client";

import { useState, type FormEvent } from 'react';
import {
  MdCheckCircle,
  MdEdit,
  MdAccessTime,
  MdPlace,
  MdPerson,
} from 'react-icons/md';
import { SheetDialog } from '@/components/ui/sheet-dialog';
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

  const remaining = 200 - motivo.length;
  const limitAnnouncement =
    remaining === 0
      ? 'Límite de 200 caracteres alcanzado.'
      : remaining === 20 || remaining === 10 || remaining === 5
        ? `Quedan ${remaining} caracteres disponibles.`
        : '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (motivo.trim().length < 8) {
      setError('Por favor describe el motivo de la atención (mínimo 8 caracteres).');
      return;
    }
    setError(null);
    void onConfirm(motivo);
  };

  const footer = (
    <div className="flex gap-2.5">
      <button
        type="button"
        disabled={isSubmitting}
        onClick={onCancel}
        className="flex-1 min-h-11 rounded-xl border border-uct-border bg-uct-card text-uct-base-text font-semibold text-xs hover:bg-uct-primary/5 active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors disabled:opacity-50 cursor-pointer"
      >
        Cancelar
      </button>
      <button
        type="submit"
        form="request-form"
        disabled={isSubmitting}
        className="flex-1 min-h-11 rounded-xl bg-uct-primary text-white font-semibold text-xs hover:bg-uct-primary-hover active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-75 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <div
              className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Enviando solicitud…</span>
          </>
        ) : (
          <>
            <MdCheckCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>Enviar solicitud</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <SheetDialog
      open={true}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title="Solicitar cita académica"
      description="Tu solicitud quedará pendiente hasta que el docente la confirme."
      closeLabel="Cerrar solicitud de cita"
      leading={
        <div
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-uct-primary/10 text-uct-primary-text"
          aria-hidden="true"
        >
          <MdEdit className="size-5" />
        </div>
      }
      footer={footer}
    >
      <form id="request-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Resumen del bloque y docente */}
        <section
          aria-label="Detalles de la cita seleccionada"
          className="rounded-xl bg-uct-bg border border-uct-border p-3.5 space-y-2 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-sm text-uct-base-text truncate">
              {docente.nombre}
            </h3>
            <span className="font-semibold text-uct-primary-text shrink-0">
              {docente.cargo}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-uct-text-secondary pt-1 border-t border-uct-border">
            <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-uct-base-text">
              <MdAccessTime className="size-3.5 text-uct-primary-text shrink-0" aria-hidden="true" />
              <span>{bloque.fechaTexto} ({bloque.inicio} - {bloque.fin} hrs)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-uct-text-secondary">
              <MdPlace className="size-3.5 text-uct-primary-text shrink-0" aria-hidden="true" />
              <span>{bloque.modalidad}</span>
            </span>
          </div>
        </section>

        {/* Datos del estudiante solicitante */}
        {student && (
          <section
            aria-label="Datos del estudiante solicitante"
            className="rounded-xl bg-uct-bg border border-uct-border p-3 space-y-1 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-uct-base-text flex items-center gap-1.5">
                <MdPerson className="size-3.5 text-uct-primary-text shrink-0" aria-hidden="true" />
                <span>{student.name}</span>
              </span>
              <span className="text-uct-text-secondary tabular-nums font-medium">
                {student.rut}
              </span>
            </div>
            <p className="text-uct-text-secondary text-xs truncate">
              {student.program} · {student.email}
            </p>
          </section>
        )}

        {/* Input de motivo */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="motivo-textarea"
              className="text-xs font-bold text-uct-base-text"
            >
              Motivo de la consulta <span aria-hidden="true" className="text-uct-danger-text">*</span>
            </label>
            <span className="text-xs text-uct-text-secondary tabular-nums">
              {motivo.length}/200
            </span>
          </div>
          <span role="status" aria-live="polite" className="sr-only">
            {limitAnnouncement}
          </span>
          <textarea
            id="motivo-textarea"
            rows={3}
            maxLength={200}
            required
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Describe brevemente la temática, consulta de cátedra o certamen a revisar…"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'motivo-error' : undefined}
            className={`w-full p-3 rounded-xl bg-uct-card border text-xs text-uct-base-text placeholder:text-uct-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors resize-none shadow-xs ${
              error ? 'border-red-500 ring-1 ring-red-500' : 'border-uct-control-border'
            }`}
          />
          {error && (
            <p id="motivo-error" role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
              {error}
            </p>
          )}
        </div>

        {/* Sugerencias rápidas M3 Suggestion Chips */}
        <div className="space-y-1.5">
          <span className="text-xs text-uct-text-secondary font-medium block">
            Sugerencias de motivo:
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
                className="text-xs px-3 min-h-11 rounded-lg bg-uct-primary-light text-uct-navy dark:text-uct-base-text hover:bg-uct-primary/20 active:scale-98 border border-uct-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors text-left font-medium cursor-pointer"
              >
                + {sug}
              </button>
            ))}
          </div>
        </div>
      </form>
    </SheetDialog>
  );
}
