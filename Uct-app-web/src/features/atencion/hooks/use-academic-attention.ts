"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  docentesUCT,
  bloquesHorariosUCT,
  solicitudesInicialesUCT,
} from '@/mocks/atencion.mock';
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
  const getBloquesDocente = useCallback((docenteId: string): BloqueHorario[] => {
    return bloquesHorariosUCT.filter(
      (b) => b.docenteId === docenteId && b.disponible
    );
  }, []);

  // Registrar nueva solicitud (Simulación)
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
      };

      setSolicitudes((prev) => [nueva, ...prev]);
      return nueva;
    },
    []
  );

  // Cancelar solicitud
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
