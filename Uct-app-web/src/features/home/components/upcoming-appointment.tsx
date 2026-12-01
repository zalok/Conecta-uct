"use client";

import { useMemo } from 'react';
import Link from 'next/link';
import { MdArrowForward } from 'react-icons/md';
import { AppointmentCard } from '@/components/atencion/appointment-card';
import { useAppointments } from '@/hooks/use-appointments';
import type { SolicitudAtencion } from '@/types/atencion';

const ACTIVE_STATES = new Set<SolicitudAtencion['estado']>([
  'Pendiente en Google',
  'Registrada localmente',
  'Enviada',
  'Confirmada',
  'Reprogramada por docente',
]);

export function UpcomingAppointment() {
  const { solicitudes } = useAppointments();

  const proxima = useMemo(() => {
    const active = solicitudes.filter((s) => ACTIVE_STATES.has(s.estado));
    if (active.length === 0) return null;
    return [...active].sort((a, b) =>
      (a.startsAtIso ?? a.fechaIso ?? '').localeCompare(
        b.startsAtIso ?? b.fechaIso ?? ''
      )
    )[0];
  }, [solicitudes]);

  if (!proxima) return null;

  return (
    <section className="space-y-2.5">
      <h2 className="font-heading text-sm font-bold tracking-wide uppercase text-uct-base-text">
        Próxima Cita Docente
      </h2>

      <AppointmentCard
        solicitud={proxima}
        headingAs="h3"
        action={
          <Link
            href="/atencion"
            className="inline-flex min-h-11 -mr-2 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-uct-primary-text transition-colors motion-reduce:transition-none hover:bg-uct-primary/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
          >
            <span>Ver citas</span>
            <MdArrowForward aria-hidden="true" className="size-3.5 shrink-0" />
          </Link>
        }
      />
    </section>
  );
}
