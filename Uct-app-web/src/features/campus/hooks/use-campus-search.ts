"use client";

import { useState, useMemo, useEffect } from 'react';
import { salasCampusNorte, edificiosCampusNorte, pisosCampusNorte } from '@/mocks/campus.mock';
import type { Sala, Edificio, Piso } from '@/types/campus';

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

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

  const cleanInitialSalaId = useMemo(() => {
    if (!initialSalaId) return null;
    const match = initialSalaId.match(/(cjp\d{2}_\d+)/i);
    return match ? `sala-${match[1].toLowerCase()}` : initialSalaId.toLowerCase();
  }, [initialSalaId]);

  const [selectedSalaId, setSelectedSalaId] = useState<string | null>(cleanInitialSalaId);
  const [buildings, setBuildings] = useState<Edificio[]>(edificiosCampusNorte);
  const [rooms, setRooms] = useState<Sala[]>(salasCampusNorte);

  useEffect(() => {
    let active = true;
    fetch('/api/campus')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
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
        coordenadas: { lat: -38.7028, lng: -72.5488 },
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
  }, [buildings, rooms]);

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

  const salaSeleccionada = useMemo(() => {
    if (!selectedSalaId) return null;
    const clean = selectedSalaId.toLowerCase();
    return (
      salasEnriquecidas.find(
        (s) => s.id === clean || s.codigo.toLowerCase() === clean.replace('sala-', '')
      ) ?? null
    );
  }, [salasEnriquecidas, selectedSalaId]);

  const roomCountByBuilding = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const sala of salasEnriquecidas) {
      counts[sala.edificioId] = (counts[sala.edificioId] ?? 0) + 1;
    }
    return counts;
  }, [salasEnriquecidas]);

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
    edificios: buildings,
    roomCountByBuilding,
  };
}
