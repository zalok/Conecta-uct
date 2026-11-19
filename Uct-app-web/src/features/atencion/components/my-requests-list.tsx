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
  MdSync,
  MdCheckCircle,
  MdWarningAmber,
  MdEventRepeat,
} from 'react-icons/md';
import type { SolicitudAtencion } from '@/types/atencion';

interface MyRequestsListProps {
  solicitudes: SolicitudAtencion[];
  isSyncingGoogle?: boolean;
  lastGoogleSync?: string | null;
  onSyncGoogle?: () => void;
  onRescheduleDocente?: (docenteId: string) => void;
  onCancelRequest: (id: string) => void;
  onGoToDirectory: () => void;
}

export function MyRequestsList({
  solicitudes,
  isSyncingGoogle = false,
  lastGoogleSync = null,
  onSyncGoogle,
  onRescheduleDocente,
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
      {/* Barra de sincronización dinámica con Google Calendar */}
      <div className="p-3 rounded-xl bg-uct-card border border-uct-border flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`size-2 rounded-full shrink-0 ${
              isSyncingGoogle
                ? 'bg-uct-primary animate-ping'
                : 'bg-emerald-500'
            }`}
          />
          <div className="truncate">
            <span className="font-semibold text-uct-base-text block truncate">
              Sincronización en vivo con Google Calendar
            </span>
            <span className="text-(length:--uct-font-size-11) text-uct-text-muted block truncate">
              {lastGoogleSync
                ? `Última verificación: ${lastGoogleSync} (auto cada 15s)`
                : 'Verificando disponibilidad del docente...'}
            </span>
          </div>
        </div>

        {onSyncGoogle && (
          <button
            type="button"
            disabled={isSyncingGoogle}
            onClick={onSyncGoogle}
            className="px-2.5 py-1.5 rounded-lg bg-uct-primary/10 hover:bg-uct-primary/15 text-uct-primary font-semibold text-xs flex items-center gap-1 shrink-0 transition-all active:scale-95 disabled:opacity-60"
          >
            <MdSync
              className={`size-3.5 ${isSyncingGoogle ? 'animate-spin' : ''}`}
            />
            <span>{isSyncingGoogle ? 'Sincronizando' : 'Actualizar'}</span>
          </button>
        )}
      </div>

      {solicitudes.map((req) => {
        const isPresencial = req.modalidad === 'Presencial';
        const isConfirming = cancellingId === req.id;
        const isGoogleLinked = req.bloqueId.startsWith('gcal-') || Boolean(req.googleEventId);
        const isDeclined = req.estado === 'Declinada por docente';
        const isReprogramada = req.estado === 'Reprogramada por docente' || Boolean(req.reprogramadaPorDocente);
        const isConfirmed = (req.estado === 'Confirmada' || isGoogleLinked) && !isDeclined && !isReprogramada;
        const isPendingGoogle = req.estado === 'Pendiente en Google';

        return (
          <div
            key={req.id}
            className={`p-4 rounded-xl bg-uct-card border shadow-xs space-y-3 transition-all ${
              isDeclined
                ? 'border-red-500/40 bg-red-500/[0.02]'
                : isReprogramada
                  ? 'border-blue-500/40 bg-blue-500/[0.02]'
                  : isConfirmed
                    ? 'border-emerald-500/35'
                    : 'border-uct-border'
            }`}
          >
            {/* Cabecera de la tarjeta con estado dinámico */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                  {req.docenteCargo}
                </span>
                <h4 className="font-heading font-bold text-base text-uct-base-text mt-0.5 leading-snug">
                  {req.docenteNombre}
                </h4>
                <p className="text-xs text-uct-text-muted truncate">
                  {req.unidadAcademica}
                </p>
              </div>

              {isDeclined ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30 shrink-0">
                  <MdWarningAmber className="size-3.5" />
                  <span>Declinada / Liberada</span>
                </span>
              ) : isReprogramada ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 shrink-0">
                  <MdCalendarMonth className="size-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Reprogramada por docente</span>
                </span>
              ) : isConfirmed ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  <MdCheckCircle className="size-3.5 text-emerald-600" />
                  <span>Confirmada en Google</span>
                </span>
              ) : isPendingGoogle ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shrink-0">
                  <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Pendiente en Google</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  <MdCheckCircle className="size-3.5 text-emerald-600" />
                  <span>Confirmada</span>
                </span>
              )}
            </div>

            {/* Banner dinámico según respuesta de Google Calendar */}
            {isDeclined && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-900 dark:text-red-200 space-y-2">
                <div className="flex items-start gap-2">
                  <MdWarningAmber className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Cita declinada o cancelada:</strong> Este horario
                    volvió a quedar libre en el Google Calendar del docente.
                    Puedes elegir un nuevo horario disponible.
                  </p>
                </div>
                {onRescheduleDocente && (
                  <button
                    type="button"
                    onClick={() => onRescheduleDocente(req.docenteId)}
                    className="w-full py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-98 shadow-xs"
                  >
                    <MdEventRepeat className="size-4" />
                    <span>Elegir nuevo horario con {req.docenteNombre}</span>
                  </button>
                )}
              </div>
            )}

            {isReprogramada && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2 leading-relaxed">
                <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Horario actualizado por el docente:</strong> El
                  profesor ajustó la fecha u hora en Google Calendar a la
                  mostrada abajo.
                </span>
              </div>
            )}

            {isPendingGoogle && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-(length:--uct-font-size-11) text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
                <MdInfoOutline className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Sincronizando con el Google Calendar del docente.
                </span>
              </div>
            )}

            {isConfirmed && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-(length:--uct-font-size-11) text-emerald-900 dark:text-emerald-200 flex items-center gap-2 leading-relaxed">
                <MdCheckCircle className="size-4 text-emerald-600 shrink-0" />
                <span>
                  Bloque reservado y sincronizado automáticamente en Google
                  Calendar.
                </span>
              </div>
            )}

            {/* Fecha y Bloque */}
            <div className="p-2.5 rounded-lg bg-uct-bg border border-uct-border text-xs flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 font-semibold tabular-nums ${
                  isDeclined
                    ? 'line-through text-uct-text-muted'
                    : 'text-uct-base-text'
                }`}
              >
                <MdAccessTime className="size-4 text-uct-primary" />
                <span>
                  {req.fechaTexto} · {req.horarioTexto}
                </span>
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

            {/* Sincronización opcional con Google Calendar del alumno */}
            {req.googleCalendarSyncUrl && !isDeclined && (
              <div>
                <a
                  href={req.googleCalendarSyncUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 text-blue-900 dark:text-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
                >
                  <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Guardar copia en mi Google Calendar (Opcional)</span>
                  <MdOpenInNew className="size-3 text-blue-600 dark:text-blue-400 shrink-0" />
                </a>
              </div>
            )}

            {/* Footer con fecha de registro y cancelar */}
            <div className="pt-2 border-t border-uct-border flex items-center justify-between text-xs">
              <span className="text-uct-text-muted">
                Registrada el {req.creadaEn}
                {req.ultimaSincronizacion
                  ? ` · Sync ${req.ultimaSincronizacion}`
                  : ''}
              </span>

              {isConfirming ? (
                <div className="flex items-center gap-1.5 animate-in fade-in">
                  <span className="text-red-600 font-bold text-xs">
                    ¿Confirmar?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCancellingId(null);
                      void onCancelRequest(req.id);
                    }}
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
                  <span>
                    {isDeclined ? 'Quitar registro' : 'Cancelar cita'}
                  </span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
