"use client";

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MdMyLocation } from 'react-icons/md';
import { campusNorte, edificiosCampusNorte } from '@/mocks/campus.mock';
import { cn } from '@/lib/utils';
import type { Campus, Edificio } from '@/types/campus';

interface CampusLeafletMapProps {
  selectedBuildingId?: string | null;
  onSelectBuilding?: (buildingId: string | null) => void;
  className?: string;
  campus?: Campus;
  buildings?: Edificio[];
  desktopLeftInsetPx?: number;
  bottomInsetPx?: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function setViewWithInset(
  map: L.Map,
  latlng: L.LatLngExpression,
  zoom: number,
  leftInsetPx: number,
  bottomInsetPx: number,
  animateOverride?: boolean
) {
  const animate = animateOverride ?? !prefersReducedMotion();
  const size = map.getSize();
  const clampedLeft =
    leftInsetPx > 0 ? Math.min(leftInsetPx, Math.max(0, size.x - 160)) : 0;
  const clampedBottom =
    bottomInsetPx > 0 ? Math.min(bottomInsetPx, Math.max(0, size.y - 220)) : 0;

  if (clampedLeft <= 0 && clampedBottom <= 0) {
    map.setView(latlng, zoom, { animate });
    return;
  }

  const targetPoint = map.project(latlng, zoom);
  const offsetCenter = map.unproject(
    L.point(targetPoint.x - clampedLeft / 2, targetPoint.y + clampedBottom / 2),
    zoom
  );
  map.setView(offsetCenter, zoom, { animate });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createBuildingPinIcon(label: string, isSelected: boolean): L.DivIcon {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="uct-marker-pin${isSelected ? ' is-active' : ''}">${escapeHtml(label)}</div>`,
    iconSize: [52, 34],
    iconAnchor: [26, 17],
  });
}

export default function CampusLeafletMap({
  selectedBuildingId = null,
  onSelectBuilding,
  className,
  campus = campusNorte,
  buildings = edificiosCampusNorte,
  desktopLeftInsetPx = 0,
  bottomInsetPx = 0,
}: CampusLeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectBuildingRef = useRef(onSelectBuilding);
  const campusRef = useRef(campus);
  const selectedBuildingIdRef = useRef(selectedBuildingId);
  const desktopLeftInsetPxRef = useRef(desktopLeftInsetPx);
  const bottomInsetPxRef = useRef(bottomInsetPx);

  useEffect(() => {
    onSelectBuildingRef.current = onSelectBuilding;
  }, [onSelectBuilding]);

  useEffect(() => {
    campusRef.current = campus;
  }, [campus]);

  useEffect(() => {
    selectedBuildingIdRef.current = selectedBuildingId;
  }, [selectedBuildingId]);

  useEffect(() => {
    desktopLeftInsetPxRef.current = desktopLeftInsetPx;
  }, [desktopLeftInsetPx]);

  useEffect(() => {
    bottomInsetPxRef.current = bottomInsetPx;
  }, [bottomInsetPx]);

  // Montaje único del mapa Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialCampus = campusRef.current;
    const map = L.map(mapContainerRef.current, {
      center: [initialCampus.center.lat, initialCampus.center.lng],
      zoom: initialCampus.zoom,
      minZoom: 13,
      maxZoom: 19,
      zoomControl: false,
    });

    mapInstanceRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
      if (!selectedBuildingIdRef.current) {
        const currentCampus = campusRef.current;
        setViewWithInset(
          map,
          [currentCampus.center.lat, currentCampus.center.lng],
          currentCampus.zoom,
          desktopLeftInsetPxRef.current,
          bottomInsetPxRef.current,
          false
        );
      }
    }, 150);

    let rafId: number | null = null;
    const container = mapContainerRef.current;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || rect.width <= 0 || rect.height <= 0) return;
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            rafId = window.requestAnimationFrame(() => {
              rafId = null;
              map.invalidateSize({ animate: false });
            });
          })
        : null;
    resizeObserver?.observe(container);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    map.on('click', () => {
      onSelectBuildingRef.current?.(null);
    });

    const markersMap = markersMapRef.current;

    return () => {
      window.clearTimeout(resizeTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      markersMap.clear();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Marcadores y límites dinámicos según los edificios disponibles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const markersMap = markersMapRef.current;
    markersMap.forEach((marker) => marker.remove());
    markersMap.clear();

    const bounds = L.latLngBounds(
      [campus.bounds.minLat, campus.bounds.minLng],
      [campus.bounds.maxLat, campus.bounds.maxLng]
    );

    buildings.forEach((bld) => {
      bounds.extend([bld.coordenadas.lat, bld.coordenadas.lng]);

      const isSelected = selectedBuildingIdRef.current === bld.id;
      const marker = L.marker([bld.coordenadas.lat, bld.coordenadas.lng], {
        icon: createBuildingPinIcon(bld.id, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
        title: `${bld.id} · ${bld.nombre}`,
        alt: `Edificio ${bld.id}, ${bld.nombre}`,
        keyboard: true,
      }).addTo(map);

      marker.on('click', () => {
        onSelectBuildingRef.current?.(bld.id);
        setViewWithInset(
          map,
          [bld.coordenadas.lat, bld.coordenadas.lng],
          18,
          desktopLeftInsetPxRef.current,
          bottomInsetPxRef.current
        );
      });

      markersMap.set(bld.id, marker);
    });

    map.setMaxBounds(bounds.pad(0.25));
  }, [buildings, campus]);

  // Sincronización de pin activo y centrado al cambiar selección externa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersMapRef.current.forEach((marker, id) => {
      const bld = buildings.find((item) => item.id === id);
      if (!bld) return;

      const isSelected = selectedBuildingId === id;
      marker.setIcon(createBuildingPinIcon(bld.id, isSelected));
      marker.setZIndexOffset(isSelected ? 500 : 0);
    });

    if (selectedBuildingId) {
      const target = buildings.find((item) => item.id === selectedBuildingId);
      if (target) {
        map.invalidateSize();
        setViewWithInset(
          map,
          [target.coordenadas.lat, target.coordenadas.lng],
          18,
          desktopLeftInsetPxRef.current,
          bottomInsetPxRef.current
        );
      }
    }
  }, [selectedBuildingId, buildings]);

  const handleResetView = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentCampus = campusRef.current;
    setViewWithInset(
      map,
      [currentCampus.center.lat, currentCampus.center.lng],
      currentCampus.zoom,
      desktopLeftInsetPxRef.current,
      bottomInsetPxRef.current
    );
    onSelectBuilding?.(null);
  };

  return (
    <div
      role="region"
      aria-label="Mapa interactivo del campus"
      className={cn(
        'relative isolate w-full h-full overflow-hidden bg-uct-card',
        className
      )}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      <button
        type="button"
        onClick={handleResetView}
        aria-label="Centrar mapa en el campus"
        title="Centrar Campus"
        className="absolute top-19 right-14 md:top-2.5 z-10 min-h-11 min-w-11 px-3 md:px-3.5 rounded-xl bg-uct-card/95 backdrop-blur-md border border-uct-border text-uct-base-text text-xs font-semibold shadow-sm flex items-center justify-center gap-1.5 hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors active:scale-95 cursor-pointer"
      >
        <MdMyLocation className="size-4 text-uct-primary shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Centrar Campus</span>
      </button>
    </div>
  );
}
