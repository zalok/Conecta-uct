"use client";

import { useMemo, useRef, useState } from 'react';
import {
  MdCalendarMonth,
  MdDeleteOutline,
  MdEventRepeat,
  MdSync,
} from 'react-icons/md';
import { AppointmentCard } from '@/components/atencion/appointment-card';
import { cn } from '@/lib/utils';
import { getNextRadioIndex } from '../radio-keyboard';
import type { SolicitudAtencion } from '@/types/atencion';

interface MyRequestsListProps {
  solicitudes: SolicitudAtencion[];
  isLoading?: boolean;
  isSyncingGoogle?: boolean;
  onSyncGoogle?: () => void;
  onRescheduleDocente?: (docenteId: string) => void;
  onCancelRequest: (id: string) => void;
  onGoToDirectory: () => void;
}

type RequestFilter = 'todas' | 'activas' | 'historial';

const HISTORICAL_STATES = new Set<SolicitudAtencion['estado']>([
  'Realizada',
  'Declinada por docente',
  'Cancelada',
  'Sin respuesta',
]);

export function MyRequestsList({
  solicitudes,
  isLoading = false,
  isSyncingGoogle = false,
  onSyncGoogle,
  onRescheduleDocente,
  onCancelRequest,
  onGoToDirectory,
}: MyRequestsListProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionAnnouncement, setActionAnnouncement] = useState('');
  const filterRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cancelTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const noButtonRef = useRef<HTMLButtonElement | null>(null);
  const [filter, setFilter] = useState<RequestFilter>('todas');

  const filterItems = [
    { id: 'todas' as const, label: 'Todas' },
    { id: 'activas' as const, label: 'Activas' },
    { id: 'historial' as const, label: 'Historial' },
  ];
  const activeFilterIndex = Math.max(0, filterItems.findIndex((item) => item.id === filter));

  function handleOpenCancel(id: string) {
    setCancellingId(id);
    window.requestAnimationFrame(() => noButtonRef.current?.focus());
  }

  function handleDismissCancel(id: string) {
    setCancellingId(null);
    window.requestAnimationFrame(() => cancelTriggerRefs.current[id]?.focus());
  }

  function handleConfirmCancel(req: SolicitudAtencion) {
    setCancellingId(null);
    setActionAnnouncement(`Cancelando cita con ${req.docenteNombre}.`);
    void onCancelRequest(req.id);
    window.requestAnimationFrame(() => filterRadioRefs.current[activeFilterIndex]?.focus());
  }

  const counts = useMemo(() => {
    let activas = 0;
    let historial = 0;
    for (const item of solicitudes) {
      if (HISTORICAL_STATES.has(item.estado)) historial += 1;
      else activas += 1;
    }
    return { todas: solicitudes.length, activas, historial };
  }, [solicitudes]);

  const filteredSolicitudes = useMemo(() => {
    if (filter === 'activas') {
      return solicitudes.filter((s) => !HISTORICAL_STATES.has(s.estado));
    }
    if (filter === 'historial') {
      return solicitudes.filter((s) => HISTORICAL_STATES.has(s.estado));
    }
    return solicitudes;
  }, [filter, solicitudes]);

  if (isLoading && solicitudes.length === 0) {
    return (
      <div
        role="status"
        aria-label="Cargando citas registradas"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 flex items-start gap-3.5"
          >
            <div className="size-14 rounded-xl bg-uct-primary-light animate-pulse motion-reduce:animate-none shrink-0" />
            <div className="flex-1 space-y-2.5 min-w-0">
              <div className="h-4 w-32 rounded bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
              <div className="h-5 w-48 rounded bg-uct-primary-light animate-pulse motion-reduce:animate-none" />
              <div className="h-4 w-44 rounded bg-uct-primary-light/75 animate-pulse motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (solicitudes.length === 0) {
    return (
      <div className="rounded-2xl border border-uct-border bg-uct-card p-8 text-center flex flex-col items-center gap-3.5">
        <div className="size-14 rounded-2xl bg-uct-primary/10 text-uct-primary-text flex items-center justify-center">
          <MdCalendarMonth className="size-7" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-heading font-bold text-base text-uct-base-text">
            Sin citas registradas
          </h2>
          <p className="text-xs text-uct-text-secondary mt-1 max-w-xs leading-relaxed">
            Aún no has agendado horas de atención docente en tu cuenta.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToDirectory}
          className="min-h-11 px-5 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors motion-reduce:transition-none cursor-pointer"
        >
          Explorar directorio
        </button>
      </div>
    );
  }

  const filterCountedItems = [
    { id: 'todas' as const, label: `Todas (${counts.todas})` },
    { id: 'activas' as const, label: `Activas (${counts.activas})` },
    { id: 'historial' as const, label: `Historial (${counts.historial})` },
  ];

  return (
    <div className="space-y-4">
      <p role="status" aria-live="polite" className="sr-only">
        {actionAnnouncement}
      </p>
      <div className="flex items-center justify-between gap-2">
        <div
          role="radiogroup"
          aria-label="Filtrar citas por estado"
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none"
        >
          {filterCountedItems.map((item, index) => {
            const isSelected = filter === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  filterRadioRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={index === activeFilterIndex ? 0 : -1}
                onClick={() => setFilter(item.id)}
                onKeyDown={(event) => {
                  const nextIndex = getNextRadioIndex(event.key, index, filterCountedItems.length);
                  if (nextIndex === null) return;
                  event.preventDefault();
                  setFilter(filterCountedItems[nextIndex].id);
                  filterRadioRefs.current[nextIndex]?.focus();
                }}
                className={cn(
                  'min-h-11 shrink-0 whitespace-nowrap px-3 rounded-full text-xs font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
                  isSelected
                    ? 'bg-uct-primary text-white'
                    : 'bg-uct-card text-uct-text-secondary border border-uct-border hover:bg-uct-primary/5 hover:text-uct-base-text'
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {onSyncGoogle && (
          <button
            type="button"
            disabled={isSyncingGoogle}
            onClick={onSyncGoogle}
            title={isSyncingGoogle ? 'Actualizando citas…' : 'Actualizar estado de citas'}
            aria-label={
              isSyncingGoogle
                ? 'Actualizando estado de citas'
                : 'Actualizar estado de citas'
            }
            className="size-11 shrink-0 rounded-xl bg-uct-card border border-uct-border hover:bg-uct-primary/5 text-uct-primary-text inline-flex items-center justify-center transition-colors motion-reduce:transition-none active:scale-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
          >
            <MdSync
              className={cn(
                'size-5',
                isSyncingGoogle && 'animate-spin motion-reduce:animate-none'
              )}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {filteredSolicitudes.length === 0 ? (
        <div className="rounded-2xl border border-uct-border bg-uct-card p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-uct-base-text">
            No hay citas en esta categoría
          </p>
          <button
            type="button"
            onClick={() => setFilter('todas')}
            className="min-h-11 px-4 rounded-xl bg-uct-primary/10 text-uct-primary-text text-xs font-semibold hover:bg-uct-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
          >
            Ver todas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {filteredSolicitudes.map((req) => {
            const isConfirming = cancellingId === req.id;
            const isActive = !HISTORICAL_STATES.has(req.estado);
            const canReschedule =
              (req.estado === 'Declinada por docente' ||
                req.estado === 'Sin respuesta') &&
              Boolean(onRescheduleDocente);

            let cardAction = undefined;
            if (canReschedule && onRescheduleDocente) {
              cardAction = (
                <button
                  type="button"
                  onClick={() => onRescheduleDocente(req.docenteId)}
                  className="min-h-11 px-3.5 rounded-xl bg-uct-primary/10 hover:bg-uct-primary/15 text-uct-primary-text font-semibold text-xs inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
                >
                  <MdEventRepeat className="size-4 shrink-0" aria-hidden="true" />
                  <span>Elegir otro horario</span>
                </button>
              );
            } else if (isActive) {
              cardAction = isConfirming ? (
                <div
                  className="flex items-center gap-2"
                  role="group"
                  aria-label="Confirmar cancelación de cita"
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      handleDismissCancel(req.id);
                    }
                  }}
                >
                  <span className="text-xs font-semibold text-uct-danger-text">
                    ¿Cancelar?
                  </span>
                  <button
                    type="button"
                    onClick={() => handleConfirmCancel(req)}
                    className="min-h-11 px-3.5 rounded-xl bg-red-600 text-white font-semibold text-xs hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    Sí
                  </button>
                  <button
                    ref={noButtonRef}
                    type="button"
                    onClick={() => handleDismissCancel(req.id)}
                    className="min-h-11 px-3.5 rounded-xl bg-uct-bg hover:bg-uct-border/60 text-uct-base-text text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  ref={(el) => {
                    cancelTriggerRefs.current[req.id] = el;
                  }}
                  type="button"
                  onClick={() => handleOpenCancel(req.id)}
                  aria-label={`Cancelar cita con ${req.docenteNombre}`}
                  className="min-h-11 px-2.5 -mr-2 rounded-xl text-uct-text-secondary hover:text-uct-danger-text hover:bg-red-500/10 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 cursor-pointer"
                >
                  <MdDeleteOutline className="size-4" aria-hidden="true" />
                  <span>Cancelar</span>
                </button>
              );
            }

            return (
              <AppointmentCard
                key={req.id}
                solicitud={req}
                headingAs="h2"
                action={cardAction}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
