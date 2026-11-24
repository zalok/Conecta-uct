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
  MdSchedule,
  MdWarningAmber,
  MdEventRepeat,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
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
      <div className="p-8 rounded-2xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3.5">
        <div className="size-14 rounded-2xl bg-uct-primary/10 text-uct-primary flex items-center justify-center">
          <MdCalendarMonth className="size-7" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-heading font-bold text-base text-uct-base-text">
            Sin solicitudes registradas
          </h2>
          <p className="text-xs text-uct-text-secondary mt-1 max-w-xs leading-relaxed">
            Aún no has solicitado horas de atención docente en este dispositivo.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToDirectory}
          className="min-h-11 px-5 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors shadow-xs cursor-pointer"
        >
          Explorar directorio de docentes
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de sincronización dinámica con Google Calendar */}
      <div
        role="status"
        aria-live="polite"
        className="p-3.5 rounded-2xl bg-uct-card border border-uct-border flex flex-wrap items-center justify-between gap-2.5 text-xs shadow-xs"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className={cn(
              'size-2.5 rounded-full shrink-0',
              isSyncingGoogle ? 'bg-uct-primary animate-ping' : 'bg-emerald-500'
            )}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <span className="font-semibold text-uct-base-text block truncate">
              Sincronización en vivo con Google Calendar
            </span>
            <span className="text-xs text-uct-text-secondary block truncate">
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
            aria-label={isSyncingGoogle ? 'Sincronizando con Google Calendar' : 'Actualizar sincronización con Google Calendar'}
            className="min-h-11 px-3 rounded-xl bg-uct-primary/10 hover:bg-uct-primary/15 text-uct-primary font-semibold text-xs flex items-center gap-1.5 shrink-0 transition-colors active:scale-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
          >
            <MdSync
              className={cn('size-4', isSyncingGoogle && 'animate-spin')}
              aria-hidden="true"
            />
            <span>{isSyncingGoogle ? 'Sincronizando' : 'Actualizar'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {solicitudes.map((req) => {
          const isPresencial = req.modalidad === 'Presencial';
          const isConfirming = cancellingId === req.id;
          const isGoogleLinked = req.bloqueId.startsWith('gcal-') || Boolean(req.googleEventId);
          const isDeclined = req.estado === 'Declinada por docente' || req.estado === 'Cancelada';
          const isReprogramada =
            !isDeclined &&
            (req.estado === 'Reprogramada por docente' || Boolean(req.reprogramadaPorDocente));
          const isConfirmed =
            !isDeclined && !isReprogramada && req.estado === 'Confirmada';
          const isPending = !isDeclined && !isReprogramada && !isConfirmed;

          return (
            <article
              key={req.id}
              className={cn(
                'p-4 rounded-2xl bg-uct-card border shadow-xs space-y-3.5 transition-colors',
                isDeclined
                  ? 'border-red-500/40 bg-red-500/5'
                  : isReprogramada
                    ? 'border-blue-500/40 bg-blue-500/5'
                    : isConfirmed
                      ? 'border-emerald-500/35'
                      : isPending
                        ? 'border-amber-500/35'
                        : 'border-uct-border'
              )}
            >
              {/* Cabecera de la tarjeta con estado dinámico */}
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                    {req.docenteCargo}
                  </span>
                  <h2 className="font-heading font-bold text-base text-uct-base-text mt-0.5 leading-snug">
                    {req.docenteNombre}
                  </h2>
                  <p className="text-xs text-uct-text-secondary truncate">
                    {req.unidadAcademica}
                  </p>
                </div>

                {isDeclined ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30 shrink-0">
                    <MdWarningAmber className="size-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span>
                      {req.estado === 'Cancelada' ? 'Cancelada' : 'Declinada / Liberada'}
                    </span>
                  </span>
                ) : isReprogramada ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 shrink-0">
                    <MdCalendarMonth className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Reprogramada por docente</span>
                  </span>
                ) : isConfirmed ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                    <MdCheckCircle className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{isGoogleLinked ? 'Confirmada en Google' : 'Confirmada'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shrink-0">
                    <MdSchedule className="size-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                    <span>Pendiente de confirmación</span>
                  </span>
                )}
              </div>

              {/* Banner dinámico según respuesta de Google Calendar */}
              {isDeclined && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-900 dark:text-red-200 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <MdWarningAmber className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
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
                      className="w-full min-h-11 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors active:scale-98 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 cursor-pointer"
                    >
                      <MdEventRepeat className="size-4" aria-hidden="true" />
                      <span>Elegir nuevo horario con {req.docenteNombre}</span>
                    </button>
                  )}
                </div>
              )}

              {isReprogramada && (
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2 leading-relaxed">
                  <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>Horario actualizado por el docente:</strong> El
                    profesor ajustó la fecha u hora en Google Calendar a la
                    mostrada abajo.
                  </span>
                </div>
              )}

              {isPending && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
                  <MdInfoOutline className="size-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {isGoogleLinked
                      ? 'Solicitud enviada al docente. Quedará confirmada cuando el profesor acepte la invitación en Google Calendar.'
                      : 'Solicitud registrada y pendiente de confirmación del docente.'}
                  </span>
                </div>
              )}

              {isConfirmed && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2 leading-relaxed">
                  <MdCheckCircle className="size-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    {isGoogleLinked
                      ? 'Cita confirmada por el docente y bloque reservado en Google Calendar.'
                      : 'Cita confirmada en tu agenda de solicitudes.'}
                  </span>
                </div>
              )}

              {/* Fecha y Bloque */}
              <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border text-xs flex flex-wrap items-center justify-between gap-2">
                <div
                  className={cn(
                    'flex items-center gap-1.5 font-semibold tabular-nums',
                    isDeclined
                      ? 'line-through text-uct-text-secondary'
                      : 'text-uct-base-text'
                  )}
                >
                  <MdAccessTime className="size-4 text-uct-primary" aria-hidden="true" />
                  <span>
                    {req.fechaTexto} · {req.horarioTexto}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-uct-text-secondary font-medium">
                    {isPresencial ? (
                      <>
                        <MdPlace className="size-3.5 text-uct-primary" aria-hidden="true" />
                        Presencial
                      </>
                    ) : (
                      <>
                        <MdVideocam className="size-3.5 text-emerald-600" aria-hidden="true" />
                        Virtual
                      </>
                    )}
                  </span>

                  {req.buildingId && (
                    <Link
                      href={`/campus?building=${req.buildingId}`}
                      className="min-h-11 inline-flex items-center px-2 py-1 rounded-lg text-xs text-uct-primary font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
                      aria-label={`Ver ubicación de la cita en el edificio ${req.buildingId} en el mapa`}
                    >
                      Ver en mapa ↗
                    </Link>
                  )}
                </div>
              </div>

              {/* Motivo */}
              <div className="p-3 rounded-xl bg-uct-bg border border-uct-border text-xs">
                <span className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider block">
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
                    className="w-full min-h-11 px-4 rounded-xl bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 text-blue-900 dark:text-blue-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                  >
                    <MdCalendarMonth className="size-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <span>Guardar copia en mi Google Calendar (Opcional)</span>
                    <MdOpenInNew className="size-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}

              {/* Footer con fecha de registro y cancelar */}
              <div className="pt-2 border-t border-uct-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-uct-text-secondary tabular-nums">
                  Registrada el {req.creadaEn}
                  {req.ultimaSincronizacion
                    ? ` · Sync ${req.ultimaSincronizacion}`
                    : ''}
                </span>

                {isConfirming ? (
                  <div className="flex items-center gap-2 animate-in fade-in" role="alertdialog" aria-label="Confirmar cancelación de cita">
                    <span className="text-red-600 font-bold text-xs">
                      ¿Confirmar?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCancellingId(null);
                        void onCancelRequest(req.id);
                      }}
                      className="min-h-11 px-3 rounded-xl bg-red-600 text-white font-semibold text-xs hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
                    >
                      Sí, eliminar
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancellingId(null)}
                      className="min-h-11 px-3 rounded-xl bg-uct-border/50 hover:bg-uct-border text-uct-text-secondary text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCancellingId(req.id)}
                    aria-label={isDeclined ? `Quitar registro con ${req.docenteNombre}` : `Cancelar cita con ${req.docenteNombre}`}
                    className="min-h-11 px-2.5 -mr-1 rounded-xl text-red-600 hover:text-red-700 hover:bg-red-500/10 font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 cursor-pointer"
                  >
                    <MdDeleteOutline className="size-4" aria-hidden="true" />
                    <span>
                      {isDeclined ? 'Quitar registro' : 'Cancelar cita'}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
