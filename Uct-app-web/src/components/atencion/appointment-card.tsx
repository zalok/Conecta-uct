"use client";

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  MdCalendarMonth,
  MdCheckCircle,
  MdClose,
  MdEventBusy,
  MdMap,
  MdPlace,
  MdSchedule,
  MdTaskAlt,
  MdVideocam,
  MdWarningAmber,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { SolicitudAtencion } from '@/types/atencion';

interface AppointmentCardProps {
  solicitud: SolicitudAtencion;
  headingAs?: 'h2' | 'h3';
  action?: ReactNode;
}

const INACTIVE_STATES = new Set<SolicitudAtencion['estado']>([
  'Declinada por docente',
  'Cancelada',
  'Sin respuesta',
]);

function parseDateParts(solicitud: SolicitudAtencion) {
  const iso = solicitud.fechaIso;
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return null;
  }

  const anchor = new Date(`${iso}T12:00:00Z`);
  if (!Number.isFinite(anchor.getTime())) {
    return null;
  }

  const dayNumber = String(anchor.getUTCDate());
  const monthShort = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'UTC',
    month: 'short',
  })
    .format(anchor)
    .replace('.', '')
    .toUpperCase();
  const weekdayRaw = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'UTC',
    weekday: 'short',
  })
    .format(anchor)
    .replace('.', '');
  const weekdayShort = weekdayRaw
    ? weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1)
    : '';
  const timeLabel =
    solicitud.horaInicio && solicitud.horaFin
      ? `${solicitud.horaInicio} – ${solicitud.horaFin}`
      : solicitud.horarioTexto;

  return { dayNumber, monthShort, weekdayShort, timeLabel };
}

function statusMeta(estado: SolicitudAtencion['estado']) {
  switch (estado) {
    case 'Envío pendiente':
    case 'Pendiente en Google':
    case 'Registrada localmente':
      return {
        label: estado === 'Pendiente en Google' ? 'Esperando al docente' : estado,
        badgeClass: 'bg-amber-500/14 text-amber-800 dark:text-amber-300',
        Icon: MdSchedule,
      };
    case 'Realizada':
      return {
        label: 'Realizada',
        badgeClass: 'bg-teal-500/12 text-teal-800 dark:text-teal-300',
        Icon: MdTaskAlt,
      };
    case 'Confirmada':
      return {
        label: 'Confirmada',
        badgeClass: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300',
        Icon: MdCheckCircle,
      };
    case 'Reprogramada por docente':
      return {
        label: 'Reprogramada',
        badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300',
        Icon: MdCalendarMonth,
      };
    case 'Declinada por docente':
      return {
        label: 'Declinada',
        badgeClass: 'bg-red-500/12 text-red-700 dark:text-red-300',
        Icon: MdWarningAmber,
      };
    case 'Sin respuesta':
      return {
        label: 'Sin respuesta',
        badgeClass: 'bg-uct-bg text-uct-text-secondary',
        Icon: MdEventBusy,
      };
    case 'Cancelada':
      return {
        label: 'Cancelada',
        badgeClass: 'bg-uct-bg text-uct-text-secondary',
        Icon: MdClose,
      };
    default:
      return {
        label: 'Pendiente',
        badgeClass: 'bg-amber-500/14 text-amber-800 dark:text-amber-300',
        Icon: MdSchedule,
      };
  }
}

export function AppointmentCard({
  solicitud,
  headingAs = 'h2',
  action,
}: AppointmentCardProps) {
  const HeadingTag = headingAs;
  const isPresencial = solicitud.modalidad === 'Presencial';
  const isInactive = INACTIVE_STATES.has(solicitud.estado);
  const canShowMap = Boolean(isPresencial && solicitud.buildingId);
  const dateParts = parseDateParts(solicitud);
  const status = statusMeta(solicitud.estado);
  const StatusIcon = status.Icon;

  return (
    <article className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        {dateParts && (
          <div
            aria-hidden="true"
            className={cn(
              'w-14 shrink-0 rounded-xl bg-uct-bg py-2 text-center select-none',
              isInactive && 'opacity-65'
            )}
          >
            <span className="block font-heading text-xl font-bold leading-none tabular-nums text-uct-base-text">
              {dateParts.dayNumber}
            </span>
            <span className="mt-1 block text-xs font-semibold uppercase tracking-wide text-uct-text-secondary">
              {dateParts.monthShort}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dl className="min-w-0 flex-1">
              <dt className="sr-only">Horario</dt>
              <dd>
                <time
                  dateTime={solicitud.startsAtIso ?? solicitud.fechaIso}
                  className={cn(
                    'block truncate text-sm font-semibold tabular-nums',
                    isInactive
                      ? 'line-through text-uct-text-secondary'
                      : 'text-uct-base-text'
                  )}
                >
                  {dateParts
                    ? `${dateParts.weekdayShort} · ${dateParts.timeLabel}`
                    : `${solicitud.fechaTexto} · ${solicitud.horarioTexto}`}
                </time>
              </dd>
            </dl>

            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0',
                status.badgeClass
              )}
            >
              <StatusIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          </div>

          <HeadingTag className="mt-1 font-heading text-base font-bold leading-snug tracking-tight text-uct-base-text line-clamp-2 wrap-anywhere">
            {solicitud.docenteNombre}
          </HeadingTag>

          <dl className="mt-2">
            <dt className="sr-only">Lugar</dt>
            <dd className="flex items-start gap-1.5 text-xs leading-relaxed text-uct-text-secondary">
              {isPresencial ? (
                <MdPlace
                  className="mt-0.5 size-4 shrink-0 text-uct-primary"
                  aria-hidden="true"
                />
              ) : (
                <MdVideocam
                  className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 wrap-break-word">
                {solicitud.ubicacion || solicitud.modalidad}
              </span>
            </dd>
          </dl>
        </div>
      </div>

      {(canShowMap || action) && (
        <div className="mt-3.5 pt-2.5 border-t border-uct-border flex flex-wrap items-center justify-between gap-2">
          {canShowMap && (
            <Link
              href={`/campus?building=${solicitud.buildingId}`}
              className="min-h-11 -ml-2 inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-uct-primary transition-colors motion-reduce:transition-none hover:bg-uct-primary/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
              aria-label={`Ver ubicación con ${solicitud.docenteNombre} en el mapa`}
            >
              <MdMap className="size-4 shrink-0" aria-hidden="true" />
              <span>Ver mapa</span>
            </Link>
          )}

          {action && <div className="ml-auto flex items-center">{action}</div>}
        </div>
      )}
    </article>
  );
}
