"use client";

import Link from 'next/link';
import {
  MdAccessTime,
  MdCalendarMonth,
  MdCheckCircle,
  MdHistory,
  MdMap,
  MdPlace,
  MdSchedule,
  MdTaskAlt,
  MdVideocam,
} from 'react-icons/md';
import { SheetDialog } from '@/components/ui/sheet-dialog';
import type { EventoTrazaSolicitud, SolicitudAtencion } from '@/types/atencion';

interface AppointmentDetailDialogProps {
  appointment: SolicitudAtencion | null;
  onClose: () => void;
}

function statusBadge(estado: SolicitudAtencion['estado']) {
  if (estado === 'Realizada') {
    return {
      label: 'Realizada',
      className:
        'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/30',
      Icon: MdTaskAlt,
    };
  }
  if (estado === 'Confirmada') {
    return {
      label: 'Confirmada',
      className:
        'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
      Icon: MdCheckCircle,
    };
  }
  if (estado === 'Reprogramada por docente') {
    return {
      label: 'Reprogramada por docente',
      className:
        'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30',
      Icon: MdCalendarMonth,
    };
  }
  return {
    label: 'Pendiente de confirmación',
    className:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    Icon: MdSchedule,
  };
}

function eventLabel(event: EventoTrazaSolicitud): string {
  switch (event.toStatus) {
    case 'pending':
      return 'Solicitud registrada';
    case 'confirmed':
      return 'Confirmada por docente';
    case 'rescheduled':
      return 'Reprogramada por docente';
    case 'completed':
      return 'Cita realizada';
    default:
      return event.toStatus;
  }
}

export function AppointmentDetailDialog({
  appointment,
  onClose,
}: AppointmentDetailDialogProps) {
  const badge = appointment ? statusBadge(appointment.estado) : null;
  const BadgeIcon = badge?.Icon;

  const footer = appointment ? (
    <div className="flex flex-wrap gap-2.5">
      {appointment.buildingId && (
        <Link
          href={`/campus?building=${appointment.buildingId}`}
          onClick={onClose}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-uct-border bg-uct-card px-4 text-xs font-semibold text-uct-base-text transition-colors motion-reduce:transition-none hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
        >
          <MdMap aria-hidden="true" className="size-4 shrink-0 text-uct-primary-text" />
          <span>Ver en mapa</span>
        </Link>
      )}
      <Link
        href="/atencion"
        onClick={onClose}
        className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-uct-primary px-4 text-xs font-semibold text-white shadow-xs transition-colors motion-reduce:transition-none hover:bg-uct-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
      >
        <MdCalendarMonth aria-hidden="true" className="size-4 shrink-0" />
        <span>Gestionar en Atención</span>
      </Link>
    </div>
  ) : undefined;

  return (
    <SheetDialog
      open={Boolean(appointment)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={appointment ? `Cita · ${appointment.docenteNombre}` : ''}
      description={
        appointment
          ? `${appointment.docenteCargo} · ${appointment.unidadAcademica}`
          : undefined
      }
      closeLabel={
        appointment
          ? `Cerrar detalle de cita con ${appointment.docenteNombre}`
          : 'Cerrar detalle de cita'
      }
      footer={footer}
    >
      {appointment && badge && BadgeIcon && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${badge.className}`}
            >
              <BadgeIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>{badge.label}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-medium text-uct-text-secondary">
              {appointment.modalidad === 'Presencial' ? (
                <>
                  <MdPlace className="size-4 text-uct-primary-text" aria-hidden="true" />
                  <span>Presencial</span>
                </>
              ) : (
                <>
                  <MdVideocam className="size-4 text-emerald-600" aria-hidden="true" />
                  <span>Virtual</span>
                </>
              )}
            </span>
          </div>

          <dl className="space-y-2.5 rounded-xl border border-uct-border bg-uct-bg p-3.5 text-xs">
            <div>
              <dt className="sr-only">Fecha y horario</dt>
              <dd className="flex items-start gap-2 font-semibold tabular-nums text-uct-base-text">
                <MdAccessTime
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-primary-text"
                />
                <span>
                  {appointment.fechaTexto} · {appointment.horarioTexto}
                </span>
              </dd>
            </div>

            {appointment.ubicacion && (
              <div>
                <dt className="sr-only">Ubicación</dt>
                <dd className="flex items-start gap-2 text-uct-text-secondary">
                  <MdPlace
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-uct-primary-text"
                  />
                  <span>{appointment.ubicacion}</span>
                </dd>
              </div>
            )}
          </dl>

          <div className="rounded-xl border border-uct-border bg-uct-bg p-3 text-xs">
            <span className="block text-xs font-bold uppercase tracking-wider text-uct-text-secondary">
              Motivo
            </span>
            <p className="mt-1 italic leading-relaxed text-uct-base-text">
              &ldquo;{appointment.motivo}&rdquo;
            </p>
          </div>

          {appointment.eventos && appointment.eventos.length > 0 && (
            <details className="rounded-xl border border-uct-border bg-uct-bg/60 text-xs">
              <summary className="min-h-11 px-3 py-2 flex items-center justify-between gap-2 font-semibold text-uct-text-secondary cursor-pointer select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">
                <span className="inline-flex items-center gap-1.5">
                  <MdHistory className="size-4 text-uct-primary-text" aria-hidden="true" />
                  <span>Trazabilidad ({appointment.eventos.length})</span>
                </span>
              </summary>
              <ol className="px-3 pb-3 pt-1 space-y-2 border-t border-uct-border/60">
                {appointment.eventos.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-wrap items-baseline justify-between gap-1 text-xs"
                  >
                    <span className="font-medium text-uct-base-text">
                      {eventLabel(ev)}
                    </span>
                    <time
                      dateTime={ev.occurredAt}
                      className="text-uct-text-secondary tabular-nums"
                    >
                      {new Date(ev.occurredAt).toLocaleDateString('es-CL', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hourCycle: 'h23',
                        timeZone: 'America/Santiago',
                      })}
                    </time>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      )}
    </SheetDialog>
  );
}
