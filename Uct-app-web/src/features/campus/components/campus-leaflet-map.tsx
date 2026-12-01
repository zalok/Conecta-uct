"use client";

import { useEffect, useRef } from 'react';
import { getImageProps } from 'next/image';
import L from 'leaflet';
import { MdMyLocation } from 'react-icons/md';
import { campusNorte, edificiosCampusNorte } from '@/mocks/campus.mock';
import { cn } from '@/lib/utils';
import type { Campus, Edificio } from '@/types/campus';
import { getBuildingPhotos } from '../building-photos';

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

function createBuildingPinIcon(buildingId: string, isSelected: boolean): L.DivIcon {
  const photo = getBuildingPhotos(buildingId)?.[0];
  const pin = document.createElement('div');
  pin.className = 'uct-marker-pin';
  pin.classList.toggle('is-active', isSelected);
  pin.setAttribute('aria-hidden', 'true');

  if (photo) {
    pin.classList.add('uct-marker-pin--photo');

    const thumbnail = document.createElement('div');
    thumbnail.className = 'uct-marker-thumbnail';
    const image = document.createElement('img');
    const { props } = getImageProps({ src: photo, alt: '', width: 38, height: 38 });
    image.alt = props.alt;
    image.decoding = 'async';
    image.draggable = false;
    image.addEventListener('error', () => image.remove(), { once: true });
    image.srcset = props.srcSet ?? '';
    image.src = props.src;
    thumbnail.append(image);

    const number = document.createElement('span');
    number.className = 'uct-marker-number';
    number.textContent = buildingId.slice(-2);
    pin.append(thumbnail, number);
  } else {
    pin.textContent = buildingId;
  }

  return L.divIcon({
    className: 'custom-div-icon',
    html: pin,
    iconSize: photo ? [52, 68] : [58, 44],
    iconAnchor: photo ? [26, 68] : [29, 22],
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
    const reducedMotion = prefersReducedMotion();
    const map = L.map(mapContainerRef.current, {
      center: [initialCampus.center.lat, initialCampus.center.lng],
      zoom: initialCampus.zoom,
      minZoom: 13,
      maxZoom: 19,
      zoomControl: false,
      zoomAnimation: !reducedMotion,
      fadeAnimation: !reducedMotion,
      markerZoomAnimation: !reducedMotion,
      inertia: !reducedMotion,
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

    L.control.zoom({
      position: 'topright',
      zoomInTitle: 'Acercar mapa',
      zoomOutTitle: 'Alejar mapa',
    }).addTo(map);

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
    const keyListenerCleanups: Array<() => void> = [];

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

      const selectBuilding = () => {
        onSelectBuildingRef.current?.(bld.id);
        setViewWithInset(
          map,
          [bld.coordenadas.lat, bld.coordenadas.lng],
          18,
          desktopLeftInsetPxRef.current,
          bottomInsetPxRef.current
        );
      };

      const markerElement = marker.getElement();
      markerElement?.setAttribute('aria-label', `Edificio ${bld.id}, ${bld.nombre}`);
      markerElement?.setAttribute('aria-pressed', String(isSelected));

      if (markerElement) {
        const handleMarkerKeyDown = (event: KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selectBuilding();
          }
        };
        markerElement.addEventListener('keydown', handleMarkerKeyDown);
        keyListenerCleanups.push(() => {
          markerElement.removeEventListener('keydown', handleMarkerKeyDown);
        });
      }

      marker.on('click', selectBuilding);

      markersMap.set(bld.id, marker);
    });

    map.setMaxBounds(bounds.pad(0.25));

    return () => {
      keyListenerCleanups.forEach((cleanup) => cleanup());
    };
  }, [buildings, campus]);

  // Sincronización de pin activo y centrado al cambiar selección externa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersMapRef.current.forEach((marker, id) => {
      const isSelected = selectedBuildingId === id;
      const markerElement = marker.getElement();
      markerElement?.firstElementChild?.classList.toggle('is-active', isSelected);
      markerElement?.setAttribute('aria-pressed', String(isSelected));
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
        <MdMyLocation className="size-4 text-uct-primary-text shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Centrar Campus</span>
      </button>
    </div>
  );
}
