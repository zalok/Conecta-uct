"use client";

import { useState, useEffect } from 'react';
import { MdClose, MdCalendarMonth, MdOpenInNew } from 'react-icons/md';
import { getGoogleAppointmentEmbedUrl } from '@/lib/google-calendar';
import type { Docente } from '@/types/atencion';

interface AppointmentScheduleModalProps {
  docente: Docente;
  onClose: () => void;
}

export function AppointmentScheduleModal({
  docente,
  onClose,
}: AppointmentScheduleModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const rawUrl = docente.googleCalendarUrl ?? '';
  const embedUrl = getGoogleAppointmentEmbedUrl(rawUrl);

  // Cerrar con tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-modal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-2xl bg-uct-card rounded-t-2xl sm:rounded-2xl border border-uct-border shadow-2xl h-[92vh] sm:h-[84vh] max-h-[820px] flex flex-col overflow-hidden animate-in slide-in-from-bottom-3 duration-250">
        {/* Cabecera del Modal */}
        <div className="px-4 py-3 bg-uct-card border-b border-uct-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <MdCalendarMonth className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Google Workspace
                </span>
                <span className="text-[10px] text-uct-text-muted">· En vivo</span>
              </div>
              <h3 className="font-heading font-bold text-sm text-uct-base-text truncate">
                Agenda de {docente.nombre}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg border border-uct-border text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/5 text-xs font-semibold flex items-center gap-1 transition-colors"
              title="Abrir en pantalla completa externa"
            >
              <span className="hidden sm:inline">Pantalla completa</span>
              <MdOpenInNew className="size-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/5 transition-colors"
              aria-label="Cerrar ventana de agenda"
            >
              <MdClose className="size-5" />
            </button>
          </div>
        </div>

        {/* Barra informativa */}
        <div className="px-4 py-2 bg-blue-500/5 border-b border-blue-500/15 flex items-center justify-between gap-2 text-[11px] text-blue-900 dark:text-blue-300">
          <span className="truncate">
            Selecciona un horario disponible. La cita se agendará automáticamente en Google Calendar.
          </span>
          <span className="font-semibold shrink-0">Tiempo real</span>
        </div>

        {/* Contenedor del Iframe con estado de carga */}
        <div className="relative flex-1 w-full bg-white dark:bg-neutral-900 overflow-hidden flex flex-col">
          {isLoading && !hasError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white dark:bg-neutral-900 text-uct-text-muted text-xs animate-in fade-in">
              <div className="size-8 rounded-full border-2 border-uct-primary border-t-transparent animate-spin" />
              <span>Conectando con Google Calendar...</span>
            </div>
          )}

          {hasError ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
              <p className="text-xs text-uct-text-muted max-w-xs">
                No se pudo cargar el marco interactivo dentro del navegador debido a restricciones de cookies.
              </p>
              <a
                href={rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-uct-primary text-white text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-all shadow-xs"
              >
                <span>Abrir en Google Calendar</span>
                <MdOpenInNew className="size-4" />
              </a>
            </div>
          ) : (
            <iframe
              src={embedUrl}
              title={`Horario de citas de ${docente.nombre}`}
              className="w-full h-full border-0 bg-white"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              allow="camera; microphone; fullscreen; display-capture"
            />
          )}
        </div>
      </div>
    </div>
  );
}
