'use client';

import { useState, useMemo, useCallback } from 'react';
import { docentesUCT, bloquesHorariosUCT } from '@/mocks/atencion.mock';
import { santiagoLocalToIso, useAppointments } from '@/hooks/use-appointments';
import type { Docente, BloqueHorario, CargoDocente } from '@/types/atencion';

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function useAcademicAttention() {
  const { solicitudes, occupiedSlots, isLoading: isLoadingAppointments, error: appointmentsError,
    createAppointment, cancelAppointment } = useAppointments();
  const [query, setQuery] = useState('');
  const [cargoFilter, setCargoFilter] = useState<'Todos' | CargoDocente>('Todos');
  const bloques = useMemo(() => {
    const reservedKeys = new Set(occupiedSlots.map(({ docenteId, slotKey }) => docenteId + '|' + slotKey));
    return bloquesHorariosUCT.filter(({ docenteId, id }) => !reservedKeys.has(docenteId + '|' + id));
  }, [occupiedSlots]);

  const docentes = useMemo(() => {
    const term = normalizeText(query);
    return docentesUCT.filter((docente) => (cargoFilter === 'Todos' || docente.cargo === cargoFilter) &&
      (!term || [docente.nombre, docente.unidadAcademica, ...docente.areas].some((item) => normalizeText(item).includes(term))));
  }, [query, cargoFilter]);

  const getBloquesDocente = useCallback((docenteId: string) => bloques.filter((b) => b.docenteId === docenteId), [bloques]);

  const registrarSolicitud = useCallback((docente: Docente, bloque: BloqueHorario, motivo: string) => {
    const startsAt = santiagoLocalToIso(bloque.fecha, bloque.inicio);
    const endsAt = santiagoLocalToIso(bloque.fecha, bloque.fin);
    return createAppointment({ docenteId: docente.id, slotKey: bloque.id, startsAt, endsAt,
      modality: bloque.modalidad, location: bloque.modalidad === 'Presencial' ? docente.ubicacion : 'Sesión virtual',
      buildingId: docente.buildingId, reason: motivo.trim() });
  }, [createAppointment]);

  return { query, setQuery, cargoFilter, setCargoFilter, docentes, allDocentes: docentesUCT,
    totalDocentes: docentesUCT.length, solicitudes, isLoadingAppointments, appointmentsError,
    getBloquesDocente, registrarSolicitud, cancelAppointment };
}
