'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { docentesUCT, bloquesHorariosUCT } from '@/mocks/atencion.mock';
import { santiagoLocalToIso, useAppointments } from '@/hooks/use-appointments';
import type { Docente, BloqueHorario, CargoDocente } from '@/types/atencion';

const timeZone = 'America/Santiago';
const time = new Intl.DateTimeFormat('es-CL', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const date = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const label = new Intl.DateTimeFormat('es-CL', { timeZone, weekday: 'long', day: 'numeric', month: 'short' });

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function useAcademicAttention() {
  const { solicitudes, occupiedSlots, isLoading: isLoadingAppointments, error: appointmentsError,
    refreshAppointments, createAppointment, retryAppointment, cancelAppointment } = useAppointments();
  const [query, setQuery] = useState('');
  const [cargoFilter, setCargoFilter] = useState<'Todos' | CargoDocente>('Todos');
  const [googleBlocks, setGoogleBlocks] = useState<BloqueHorario[]>([]);
  const [pilot, setPilot] = useState<Docente | null>(null);
  const pilotId = pilot?.id ?? 'doc-test-01';
  const [loadingGoogleSlots, setLoadingGoogleSlots] = useState(true);
  const [googleSlotsError, setGoogleSlotsError] = useState(false);
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const slotRequest = useRef<Promise<void> | null>(null);

  const refreshGoogleSlots = useCallback(() => {
    if (slotRequest.current) return slotRequest.current;
    setLoadingGoogleSlots(true);
    const run = (async () => {
      try {
        const response = await fetch('/api/atencion/google-slots', { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const data = await response.json() as {
          docente: Omit<Docente, 'areas' | 'modalidadHabitual'>;
          slots: { id: string; startsAt: string; endsAt: string }[];
          availabilityUnavailable: boolean;
        };
        setGoogleBlocks(data.slots.map(({ id, startsAt, endsAt }) => {
          const start = new Date(startsAt);
          const end = new Date(endsAt);
          const dayLabel = label.format(start);
          return { id, docenteId: data.docente.id, fecha: date.format(start),
            fechaTexto: dayLabel[0].toUpperCase() + dayLabel.slice(1), inicio: time.format(start), fin: time.format(end),
            duracionMinutos: (end.getTime() - start.getTime()) / 60_000, modalidad: 'Presencial',
            disponible: true, unixTimestamp: start.getTime() / 1000 };
        }));
        setPilot({ areas: [], modalidadHabitual: 'Presencial', ...data.docente });
        setGoogleSlotsError(data.availabilityUnavailable);
      } catch {
        setGoogleBlocks([]);
        setGoogleSlotsError(true);
      } finally {
        slotRequest.current = null;
        setLoadingGoogleSlots(false);
      }
    })();
    slotRequest.current = run;
    return run;
  }, []);

  const syncAllGoogleSlots = useCallback(async () => {
    setIsSyncingGoogle(true);
    try {
      await Promise.all([refreshAppointments(), refreshGoogleSlots()]);
    } finally {
      setIsSyncingGoogle(false);
    }
  }, [refreshAppointments, refreshGoogleSlots]);

  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') void syncAllGoogleSlots();
    };
    const initial = window.setTimeout(refreshVisible, 0);
    const poll = window.setInterval(refreshVisible, 60_000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [syncAllGoogleSlots]);

  const allDocentes = useMemo(() => {
    if (!pilot) return docentesUCT;
    const demo = docentesUCT.find(({ id }) => id === pilot.id);
    return [{ ...demo, ...pilot, areas: demo?.areas ?? pilot.areas }, ...docentesUCT.filter(({ id }) => id !== pilot.id)];
  }, [pilot]);

  const bloques = useMemo(() => {
    const reservedKeys = new Set(occupiedSlots.map(({ docenteId, slotKey }) => `${docenteId}|${slotKey}`));
    const pilotStarts = new Set(occupiedSlots.filter(({ docenteId }) => docenteId === pilotId)
      .map(({ startsAt }) => Date.parse(startsAt) / 1000));
    const baseMock = bloquesHorariosUCT.filter(({ docenteId }) => docenteId !== pilotId);
    return [
      ...googleBlocks.filter(({ unixTimestamp }) => unixTimestamp !== undefined && !pilotStarts.has(unixTimestamp)),
      ...baseMock.filter(({ docenteId, id }) => !reservedKeys.has(`${docenteId}|${id}`)),
    ];
  }, [occupiedSlots, googleBlocks, pilotId]);

  const docentes = useMemo(() => {
    const term = normalizeText(query);
    return allDocentes.filter((docente) => (cargoFilter === 'Todos' || docente.cargo === cargoFilter) &&
      (!term || [docente.nombre, docente.unidadAcademica, ...docente.areas].some((item) => normalizeText(item).includes(term))));
  }, [query, cargoFilter, allDocentes]);

  const getBloquesDocente = useCallback((docenteId: string) => bloques.filter((b) => b.docenteId === docenteId), [bloques]);

  const registrarSolicitud = useCallback((docente: Docente, bloque: BloqueHorario, motivo: string) => {
    const startsAt = bloque.unixTimestamp
      ? new Date(bloque.unixTimestamp * 1000).toISOString()
      : santiagoLocalToIso(bloque.fecha, bloque.inicio);
    const endsAt = bloque.unixTimestamp
      ? new Date((bloque.unixTimestamp + bloque.duracionMinutos * 60) * 1000).toISOString()
      : santiagoLocalToIso(bloque.fecha, bloque.fin);
    return createAppointment({ docenteId: docente.id, slotKey: bloque.id, startsAt, endsAt,
      modality: bloque.modalidad, location: bloque.modalidad === 'Presencial' ? docente.ubicacion : 'Sesión virtual',
      buildingId: docente.buildingId, reason: motivo.trim() });
  }, [createAppointment]);

  return { query, setQuery, cargoFilter, setCargoFilter, docentes, allDocentes, totalDocentes: allDocentes.length, pilotId,
    solicitudes, isLoadingAppointments, appointmentsError, isSyncingGoogle, loadingGoogleSlots, googleSlotsError,
    refreshGoogleSlots, syncAllGoogleSlots, getBloquesDocente, registrarSolicitud, retryAppointment, cancelAppointment };
}
