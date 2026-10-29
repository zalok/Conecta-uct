"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  MdAccessTime,
  MdPlace,
  MdVideocam,
  MdDeleteOutline,
  MdCalendarMonth,
  MdInfoOutline,
  MdOpenInNew,
} from 'react-icons/md';
import { SimulationBadge } from './simulation-badge';
import type { SolicitudAtencion } from '@/types/atencion';

interface MyRequestsListProps {
  solicitudes: SolicitudAtencion[];
  onCancelRequest: (id: string) => void;
  onGoToDirectory: () => void;
}

export function MyRequestsList({
  solicitudes,
  onCancelRequest,
  onGoToDirectory,
}: MyRequestsListProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  if (solicitudes.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3">
        <div className="size-14 rounded-full bg-uct-primary/10 text-uct-primary flex items-center justify-center">
          <MdCalendarMonth className="size-7" />
        </div>
        <div>
          <h3 className="font-heading font-bold text-base text-uct-base-text">
            Sin solicitudes registradas
          </h3>
          <p className="text-xs text-uct-text-muted mt-1 max-w-xs leading-relaxed">
            Aún no has solicitado horas de atención docente en este dispositivo.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToDirectory}
          className="px-4 py-2 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shadow-xs"
        >
          Explorar directorio de docentes
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Aviso recordatorio de simulación para todas las solicitudes */}
      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
        <MdInfoOutline className="size-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Las citas listadas a continuación están <strong>registradas localmente</strong> como simulación de prototipo.
        </p>
      </div>

      {solicitudes.map((req) => {
        const isPresencial = req.modalidad === 'Presencial';
        const isConfirming = cancellingId === req.id;

        return (
          <div
            key={req.id}
            className="p-4 rounded-xl bg-uct-card border border-uct-border shadow-xs space-y-3"
          >
            {/* Cabecera de la tarjeta */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                  {req.docenteCargo}
                </span>
                <h4 className="font-heading font-bold text-base text-uct-base-text mt-0.5">
                  {req.docenteNombre}
                </h4>
                <p className="text-xs text-uct-text-muted truncate">
                  {req.unidadAcademica}
                </p>
              </div>

              <SimulationBadge size="sm" />
            </div>

            {/* Fecha y Bloque */}
            <div className="p-2.5 rounded-lg bg-uct-bg border border-uct-border text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-uct-base-text tabular-nums">
                <MdAccessTime className="size-4 text-uct-primary" />
                <span>{req.fechaTexto} · {req.horarioTexto}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-uct-text-secondary font-medium">
                  {isPresencial ? (
                    <>
                      <MdPlace className="size-3.5 text-uct-primary" />
                      Presencial
                    </>
                  ) : (
                    <>
                      <MdVideocam className="size-3.5 text-emerald-600" />
                      Virtual
                    </>
                  )}
                </span>

                {req.buildingId && (
                  <Link
                    href={`/campus?building=${req.buildingId}`}
                    className="text-xs text-uct-primary font-bold hover:underline"
                  >
                    Ver en mapa ↗
                  </Link>
                )}
              </div>
            </div>

            {/* Motivo */}
            <div className="p-2.5 rounded-lg bg-uct-card border-l-3 border-l-uct-primary bg-uct-primary/5 text-xs">
              <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                Motivo de la Cita:
              </span>
              <p className="text-xs text-uct-base-text mt-1 italic leading-relaxed">
                &ldquo;{req.motivo}&rdquo;
              </p>
            </div>

            {/* Sincronización con Google Calendar */}
            {req.googleCalendarSyncUrl && (
              <div>
                <a
                  href={req.googleCalendarSyncUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 text-blue-900 dark:text-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
                >
                  <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Añadir a mi Google Calendar</span>
                  <MdOpenInNew className="size-3 text-blue-600 dark:text-blue-400 shrink-0" />
                </a>
              </div>
            )}

            {/* Footer con fecha de registro y cancelar */}
            <div className="pt-2 border-t border-uct-border flex items-center justify-between text-xs">
              <span className="text-uct-text-muted">
                Registrada el {req.creadaEn}
              </span>

              {isConfirming ? (
                <div className="flex items-center gap-1.5 animate-in fade-in">
                  <span className="text-red-600 font-bold text-xs">¿Confirmar?</span>
                  <button
                    type="button"
                    onClick={() => onCancelRequest(req.id)}
                    className="px-2 py-1 rounded-md bg-red-600 text-white font-semibold text-xs hover:bg-red-700"
                  >
                    Sí, eliminar
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancellingId(null)}
                    className="px-2 py-1 rounded-md bg-uct-border/50 text-uct-text-secondary text-xs"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCancellingId(req.id)}
                  className="text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 transition-colors"
                >
                  <MdDeleteOutline className="size-4" />
                  <span>Cancelar cita</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
