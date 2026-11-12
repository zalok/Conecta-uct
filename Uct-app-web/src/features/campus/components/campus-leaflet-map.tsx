"use client";

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MdMyLocation, MdPlace, MdMeetingRoom, MdClose } from 'react-icons/md';
import { campusNorte, edificiosCampusNorte } from '@/mocks/campus.mock';
import type { Edificio } from '@/types/campus';

interface CampusLeafletMapProps {
  initialBuildingId?: string | null;
  onSelectBuildingForRooms?: (buildingId: string) => void;
  className?: string;
  buildings?: Edificio[];
}

export default function CampusLeafletMap({
  initialBuildingId,
  onSelectBuildingForRooms,
  className = 'h-112',
  buildings = edificiosCampusNorte,
}: CampusLeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());

  const [selectedBuilding, setSelectedBuilding] = useState<Edificio | null>(() => {
    if (!initialBuildingId) return null;
    return buildings.find((e) => e.id === initialBuildingId) ?? null;
  });

  // Inicializar mapa de Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const bounds = L.latLngBounds(
      [campusNorte.bounds.minLat, campusNorte.bounds.minLng],
      [campusNorte.bounds.maxLat, campusNorte.bounds.maxLng]
    );

    const map = L.map(mapContainerRef.current, {
      center: [campusNorte.center.lat, campusNorte.center.lng],
      zoom: campusNorte.zoom,
      minZoom: 15,
      maxZoom: 19,
      maxBounds: bounds.pad(0.3),
      zoomControl: false,
    });

    mapInstanceRef.current = map;

    // Asegurar redibujado de teselas tras montaje o apertura de modal
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    // Capa base OpenStreetMap
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    // Controles de zoom compactos
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Marcadores de edificios
    buildings.forEach((bld) => {
      const isSelected = bld.id === initialBuildingId;
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="uct-marker-pin${isSelected ? ' is-active' : ''}">${bld.codigoCorto}</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([bld.coordenadas.lat, bld.coordenadas.lng], { icon, title: bld.nombre }).addTo(map);

      marker.on('click', () => {
        setSelectedBuilding(bld);
        map.setView([bld.coordenadas.lat, bld.coordenadas.lng], 18, { animate: true });
      });

      markersMapRef.current.set(bld.id, marker);
    });

    // Si viene con edificio inicial, centrarlo
    if (initialBuildingId) {
      const target = buildings.find((e) => e.id === initialBuildingId);
      if (target) {
        map.setView([target.coordenadas.lat, target.coordenadas.lng], 18);
      }
    }

    const markersMap = markersMapRef.current;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersMap.clear();
    };
  }, [initialBuildingId, buildings]);

  // Actualizar estilo activo del pin
  useEffect(() => {
    markersMapRef.current.forEach((marker, id) => {
      const bld = buildings.find((e) => e.id === id);
      if (!bld) return;

      const isSelected = selectedBuilding?.id === id;
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="uct-marker-pin${isSelected ? ' is-active' : ''}">${bld.codigoCorto}</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });
      marker.setIcon(icon);
    });
  }, [selectedBuilding, buildings]);

  const handleResetView = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setView([campusNorte.center.lat, campusNorte.center.lng], campusNorte.zoom, {
      animate: true,
    });
    setSelectedBuilding(null);
  };

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-uct-border bg-uct-card shadow-sm ${className}`}>
      {/* Contenedor del mapa Leaflet */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Botón flotante: Centrar Campus */}
      <button
        type="button"
        onClick={handleResetView}
        className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-uct-card/95 backdrop-blur-md border border-uct-border text-uct-base-text text-xs font-semibold shadow-md flex items-center gap-1.5 hover:bg-uct-primary/10 transition-all active:scale-95"
      >
        <MdMyLocation className="size-4 text-uct-primary" />
        <span>Centrar Campus</span>
      </button>

      {/* Ficha flotante inferior del edificio seleccionado */}
      {selectedBuilding && (
        <div className="absolute bottom-3 inset-x-3 z-10 p-3.5 rounded-xl bg-uct-card/95 backdrop-blur-md border border-uct-border shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs px-2 py-0.5 rounded-md bg-uct-primary/10 text-uct-primary font-bold">
                  {selectedBuilding.codigoCorto}
                </span>
                <span className="text-xs text-uct-text-muted flex items-center gap-0.5">
                  <MdPlace className="size-3 text-uct-primary" />
                  {selectedBuilding.sector}
                </span>
              </div>
              <h4 className="font-heading font-bold text-sm text-uct-base-text mt-1">
                {selectedBuilding.nombre}
              </h4>
              <p className="text-xs text-uct-text-muted mt-0.5 leading-snug line-clamp-2">
                {selectedBuilding.descripcion}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedBuilding(null)}
              className="p-1 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
              aria-label="Cerrar ficha"
            >
              <MdClose className="size-4" />
            </button>
          </div>

          {onSelectBuildingForRooms && (
            <div className="mt-2.5 pt-2 border-t border-uct-border flex justify-end">
              <button
                type="button"
                onClick={() => onSelectBuildingForRooms(selectedBuilding.id)}
                className="px-3 py-1.5 rounded-lg bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1 shadow-xs"
              >
                <MdMeetingRoom className="size-3.5" />
                <span>Ver salas de este edificio</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
