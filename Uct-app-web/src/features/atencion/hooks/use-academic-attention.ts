"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  docentesUCT,
  bloquesHorariosUCT,
  solicitudesInicialesUCT,
} from '@/mocks/atencion.mock';
import { buildGoogleCalendarUrl } from '@/lib/google-calendar';
import type {
  Docente,
  BloqueHorario,
  SolicitudAtencion,
  CargoDocente,
} from '@/types/atencion';

const STORAGE_KEY = 'uct.solicitudes.v1';

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function useAcademicAttention() {
  const [query, setQuery] = useState('');
  const [cargoFilter, setCargoFilter] = useState<'Todos' | CargoDocente>('Todos');
  const [solicitudes, setSolicitudes] = useState<SolicitudAtencion[]>(() => {
    if (typeof window === 'undefined') return solicitudesInicialesUCT;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as SolicitudAtencion[];
      }
    } catch {
      // Ignorar fallo de parseo
    }
    return solicitudesInicialesUCT;
  });

  // Guardar en localStorage ante cambios
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(solicitudes));
    } catch {
      // Manejar storage bloqueado o quota excedida
    }
  }, [solicitudes]);

  // Bloques calculados reactivamente según solicitudes activas (bloqueo/liberación)
  const bloques = useMemo(() => {
    const reservedBlockIds = new Set(solicitudes.map((s) => s.bloqueId));
    return bloquesHorariosUCT.map((b) => ({
      ...b,
      disponible: !reservedBlockIds.has(b.id),
    }));
  }, [solicitudes]);

  // Filtrado de docentes
  const docentesFiltrados = useMemo(() => {
    const term = normalizeText(query);

    return docentesUCT.filter((docente) => {
      if (cargoFilter !== 'Todos' && docente.cargo !== cargoFilter) {
        return false;
      }

      if (!term) return true;

      const coincideNombre = normalizeText(docente.nombre).includes(term);
      const coincideUnidad = normalizeText(docente.unidadAcademica).includes(term);
      const coincideAreas = docente.areas.some((area) =>
        normalizeText(area).includes(term)
      );

      return coincideNombre || coincideUnidad || coincideAreas;
    });
  }, [query, cargoFilter]);

  // Obtener bloques de un docente
  const getBloquesDocente = useCallback(
    (docenteId: string): BloqueHorario[] => {
      return bloques.filter((b) => b.docenteId === docenteId && b.disponible);
    },
    [bloques]
  );

  // Registrar nueva solicitud (Simulación + Deep-Link de Google Calendar)
  const registrarSolicitud = useCallback(
    (docente: Docente, bloque: BloqueHorario, motivo: string): SolicitudAtencion => {
      const ahora = new Date();
      const fechaFormateada = ahora.toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const locationStr =
        bloque.modalidad === 'Presencial'
          ? docente.ubicacion
          : 'Google Meet / Sesión Virtual UCT';

      const googleCalendarSyncUrl = buildGoogleCalendarUrl({
        title: `Consulta Docente: ${docente.nombre}`,
        startDate: bloque.fecha,
        startTime: bloque.inicio,
        endTime: bloque.fin,
        location: locationStr,
        guestEmail: docente.email,
        details: `Motivo: ${motivo.trim()}\nUnidad: ${docente.unidadAcademica}\nModalidad: ${bloque.modalidad}\nAgendado desde Conecta UCT`,
      });

      const nueva: SolicitudAtencion = {
        id: `req-${Date.now()}`,
        docenteId: docente.id,
        docenteNombre: docente.nombre,
        docenteCargo: docente.cargo,
        unidadAcademica: docente.unidadAcademica,
        buildingId: docente.buildingId,
        bloqueId: bloque.id,
        fechaTexto: bloque.fechaTexto,
        horarioTexto: `${bloque.inicio} - ${bloque.fin} hrs`,
        modalidad: bloque.modalidad,
        motivo: motivo.trim(),
        creadaEn: fechaFormateada,
        estado: 'Registrada localmente',
        simulada: true,
        fechaIso: bloque.fecha,
        horaInicio: bloque.inicio,
        horaFin: bloque.fin,
        docenteEmail: docente.email,
        ubicacion: locationStr,
        googleCalendarSyncUrl,
      };

      setSolicitudes((prev) => [nueva, ...prev]);
      return nueva;
    },
    []
  );

  // Cancelar solicitud (libera el bloque automáticamente)
  const cancelarSolicitud = useCallback((solicitudId: string) => {
    setSolicitudes((prev) => prev.filter((s) => s.id !== solicitudId));
  }, []);

  return {
    query,
    setQuery,
    cargoFilter,
    setCargoFilter,
    docentes: docentesFiltrados,
    totalDocentes: docentesUCT.length,
    solicitudes,
    getBloquesDocente,
    registrarSolicitud,
    cancelarSolicitud,
  };
}
