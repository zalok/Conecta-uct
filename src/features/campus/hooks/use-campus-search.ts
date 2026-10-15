"use client";

import { useState, useMemo } from 'react';
import { salasCampusNorte, edificiosCampusNorte, pisosCampusNorte } from '@/mocks/campus.mock';
import type { Sala, Edificio, Piso } from '@/types/campus';

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface SalaEnriquecida extends Sala {
  edificio: Edificio;
  piso: Piso;
}

export function useCampusSearch(
  initialQuery = '',
  initialSalaId?: string,
  initialEdificioId?: string | null
) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedEdificioId, setSelectedEdificioId] = useState<string | null>(
    initialEdificioId ?? null
  );
  const [selectedSalaId, setSelectedSalaId] = useState<string | null>(initialSalaId ?? null);

  // Mapeo enriquecido de salas con sus entidades padre
  const salasEnriquecidas = useMemo<SalaEnriquecida[]>(() => {
    const edificioMap = new Map(edificiosCampusNorte.map((e) => [e.id, e]));
    const pisoMap = new Map(pisosCampusNorte.map((p) => [p.id, p]));

    return salasCampusNorte.map((sala) => ({
      ...sala,
      edificio: edificioMap.get(sala.edificioId) ?? {
        id: sala.edificioId,
        campusId: sala.campusId,
        nombre: 'Edificio no especificado',
        codigoCorto: 'ED',
        coordenadas: { lat: -38.7028, lng: -72.5488 },
        descripcion: 'Sin información',
        sector: 'Central',
      },
      piso: pisoMap.get(sala.pisoId) ?? {
        id: sala.pisoId,
        edificioId: sala.edificioId,
        nivel: 'Nivel no especificado',
        tienePlano: false,
      },
    }));
  }, []);

  const salasFiltradas = useMemo(() => {
    const term = normalizeText(query);

    return salasEnriquecidas.filter((sala) => {
      // Filtro de edificio por chip
      if (selectedEdificioId && sala.edificioId !== selectedEdificioId) {
        return false;
      }

      if (!term) return true;

      const coincideCodigo = normalizeText(sala.codigo).includes(term);
      const coincideNombre = normalizeText(sala.nombre).includes(term);
      const coincideEdificio = normalizeText(sala.edificio.nombre).includes(term);
      const coincideSector = normalizeText(sala.edificio.sector).includes(term);
      const coincideReferencia = sala.referenciaAcceso
        ? normalizeText(sala.referenciaAcceso).includes(term)
        : false;

      return coincideCodigo || coincideNombre || coincideEdificio || coincideSector || coincideReferencia;
    });
  }, [salasEnriquecidas, query, selectedEdificioId]);

  const salaSeleccionada = useMemo(() => {
    if (!selectedSalaId) return null;
    return salasEnriquecidas.find((s) => s.id === selectedSalaId) ?? null;
  }, [salasEnriquecidas, selectedSalaId]);

  return {
    query,
    setQuery,
    selectedEdificioId,
    setSelectedEdificioId,
    selectedSalaId,
    setSelectedSalaId,
    salaSeleccionada,
    salas: salasFiltradas,
    totalSalas: salasEnriquecidas.length,
    edificios: edificiosCampusNorte,
  };
}
