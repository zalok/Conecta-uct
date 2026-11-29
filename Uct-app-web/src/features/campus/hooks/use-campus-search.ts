"use client";

import { useState, useMemo, useEffect } from 'react';
import { matchCampusRoom, normalizeCampusText } from '@/lib/campus-room';
import { campusNorte, salasCampusNorte, edificiosCampusNorte, pisosCampusNorte } from '@/mocks/campus.mock';
import type { Campus, Sala, Edificio, Piso } from '@/types/campus';
import { paginateRooms } from '../room-pagination';

export const normalizeText = normalizeCampusText;

const fallbackBuildings = edificiosCampusNorte.filter((building) => building.campusId === campusNorte.id);
const fallbackRooms = salasCampusNorte.filter((room) => room.campusId === campusNorte.id);

export interface SalaEnriquecida extends Omit<Sala, 'piso'> {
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
  const [rawPage, setRawPage] = useState(1);

  const [prevEdificioId, setPrevEdificioId] = useState(initialEdificioId);
  if (initialEdificioId !== prevEdificioId) {
    setPrevEdificioId(initialEdificioId);
    setSelectedEdificioId(initialEdificioId ?? null);
    setRawPage(1);
  }

  const updateQuery = (nextQuery: string) => {
    setQuery(nextQuery);
    setRawPage(1);
  };

  const updateSelectedEdificioId = (nextEdificioId: string | null) => {
    setSelectedEdificioId(nextEdificioId);
    setRawPage(1);
  };

  const [selectedSalaId, setSelectedSalaId] = useState<string | null>(
    initialSalaId?.trim() || null
  );
  const [prevSalaId, setPrevSalaId] = useState(initialSalaId);
  if (initialSalaId !== prevSalaId) {
    setPrevSalaId(initialSalaId);
    setSelectedSalaId(initialSalaId?.trim() || null);
  }

  const [campus, setCampus] = useState<Campus>(campusNorte);
  const [buildings, setBuildings] = useState<Edificio[]>(fallbackBuildings);
  const [rooms, setRooms] = useState<Sala[]>(fallbackRooms);

  useEffect(() => {
    let active = true;
    fetch('/api/campus')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (
          data.campus?.center &&
          typeof data.campus.center.lat === 'number' &&
          typeof data.campus.center.lng === 'number'
        ) {
          setCampus(data.campus);
        }
        if (Array.isArray(data.edificios) && data.edificios.length > 0) {
          setBuildings(data.edificios);
        }
        if (Array.isArray(data.salas) && data.salas.length > 0) {
          setRooms(data.salas);
        }
      })
      .catch(() => {
        // Fallback activo
      });
    return () => {
      active = false;
    };
  }, []);

  // Mapeo enriquecido de salas con sus entidades padre
  const salasEnriquecidas = useMemo<SalaEnriquecida[]>(() => {
    const edificioMap = new Map(buildings.map((e) => [e.id, e]));
    const pisoMap = new Map(pisosCampusNorte.map((p) => [p.id, p]));

    return rooms.map((sala) => ({
      ...sala,
      edificio: edificioMap.get(sala.edificioId) ?? {
        id: sala.edificioId,
        campusId: sala.campusId,
        nombre: sala.edificioId,
        codigoCorto: sala.edificioId.replace('CJP', ''),
        coordenadas: campus.center,
        descripcion: 'Edificio en Campus San Juan Pablo II',
        sector: 'Campus San Juan Pablo II',
      },
      piso: pisoMap.get(sala.pisoId) ?? {
        id: sala.pisoId,
        edificioId: sala.edificioId,
        nivel: typeof sala.piso === 'string' ? `Piso ${sala.piso}` : 'Piso 1',
        tienePlano: false,
      },
    }));
  }, [buildings, rooms, campus.center]);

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
      const coincideTipo = sala.tipo ? normalizeText(sala.tipo).includes(term) : false;
      const coincidePiso = sala.piso ? normalizeText(sala.piso.nivel).includes(term) : false;
      const coincideReferencia = sala.referenciaAcceso
        ? normalizeText(sala.referenciaAcceso).includes(term)
        : false;

      return (
        coincideCodigo ||
        coincideNombre ||
        coincideEdificio ||
        coincideSector ||
        coincideTipo ||
        coincidePiso ||
        coincideReferencia
      );
    });
  }, [salasEnriquecidas, query, selectedEdificioId]);

  const pagination = useMemo(
    () => paginateRooms(salasFiltradas, rawPage),
    [salasFiltradas, rawPage]
  );

  const salaSeleccionada = useMemo<SalaEnriquecida | null>(() => {
    if (!selectedSalaId) return null;
    const matched = matchCampusRoom(selectedSalaId, rooms);
    if (!matched) return null;
    return salasEnriquecidas.find((s) => s.id === matched.id) ?? null;
  }, [rooms, salasEnriquecidas, selectedSalaId]);

  const roomCountByBuilding = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const sala of salasEnriquecidas) {
      counts[sala.edificioId] = (counts[sala.edificioId] ?? 0) + 1;
    }
    return counts;
  }, [salasEnriquecidas]);

  return {
    query,
    setQuery: updateQuery,
    selectedEdificioId,
    setSelectedEdificioId: updateSelectedEdificioId,
    selectedSalaId,
    setSelectedSalaId,
    salaSeleccionada,
    salas: pagination.items,
    totalFilteredSalas: salasFiltradas.length,
    totalSalas: salasEnriquecidas.length,
    page: pagination.page,
    totalPages: pagination.totalPages,
    rangeStart: pagination.rangeStart,
    rangeEnd: pagination.rangeEnd,
    hasPrev: pagination.hasPrev,
    hasNext: pagination.hasNext,
    setPage: setRawPage,
    campus,
    edificios: buildings,
    roomCountByBuilding,
  };
}
