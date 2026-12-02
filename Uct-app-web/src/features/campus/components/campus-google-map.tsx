"use client";

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { getImageProps } from 'next/image';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { useTheme } from 'next-themes';
import { MdMyLocation } from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { Campus, Edificio } from '@/types/campus';
import { getBuildingPhotos } from '../building-photos';

interface CampusMapProps {
  selectedBuildingId: string | null;
  onSelectBuilding: (buildingId: string | null) => void;
  className?: string;
  campus: Campus;
  buildings: Edificio[];
  desktopLeftInsetPx: number;
  bottomInsetPx: number;
}

const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
if (key) setOptions({ key, v: 'weekly', language: 'es', region: 'CL' });

function createBuildingPin(buildingId: string) {
  const photo = getBuildingPhotos(buildingId)?.[0];
  const pin = document.createElement('div');
  pin.className = 'uct-marker-pin';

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

  return pin;
}

function applyViewWithInset(
  targetMap: google.maps.Map,
  center: google.maps.LatLngLiteral,
  zoom: number,
  leftInsetPx: number,
  bottomInsetPx: number,
) {
  targetMap.moveCamera({ center, zoom });
  const div = targetMap.getDiv();
  const clampedLeft =
    leftInsetPx > 0 ? Math.min(leftInsetPx, Math.max(0, div.clientWidth - 160)) : 0;
  const clampedBottom =
    bottomInsetPx > 0 ? Math.min(bottomInsetPx, Math.max(0, div.clientHeight - 220)) : 0;
  if (clampedLeft > 0 || clampedBottom > 0) {
    targetMap.panBy(-clampedLeft / 2, clampedBottom / 2);
  }
}

function CampusMap({ campus, buildings, selectedBuildingId, onSelectBuilding, className,
  desktopLeftInsetPx, bottomInsetPx, dark }: CampusMapProps & { dark: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const markers = useRef(new Map<string, google.maps.marker.AdvancedMarkerElement>());
  const select = useEffectEvent(onSelectBuilding);
  const initialCamera = useEffectEvent(() => ({ center: campus.center, zoom: campus.zoom }));

  useEffect(() => {
    const element = container.current;
    if (!element || !key) return;
    let active = true;
    let click: google.maps.MapsEventListener | undefined;
    const authWindow = window as Window & { gm_authFailure?: () => void };
    const onAuthFailure = () => setFailed(true);
    authWindow.gm_authFailure = onAuthFailure;
    Promise.all([importLibrary('maps'), importLibrary('marker')]).then(([maps]) => {
      if (!active) return;
      const instance = new maps.Map(element, {
        ...initialCamera(),
        mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
        colorScheme: dark ? 'DARK' : 'LIGHT',
        minZoom: 13, maxZoom: 19,
        disableDefaultUI: true, clickableIcons: false,
        zoomControl: true, zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
        gestureHandling: 'greedy',
      });
      click = instance.addListener('click', () => select(null));
      setMap(instance);
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      click?.remove();
      if (authWindow.gm_authFailure === onAuthFailure) delete authWindow.gm_authFailure;
      element.replaceChildren();
    };
  }, [dark]);

  useEffect(() => {
    if (!map) return;
    const { minLat, maxLat, minLng, maxLng } = campus.bounds;
    const bounds = new google.maps.LatLngBounds({ south: minLat, north: maxLat, west: minLng, east: maxLng });
    const current = markers.current;
    for (const building of buildings) {
      bounds.extend(building.coordenadas);
      const marker = new google.maps.marker.AdvancedMarkerElement({
        position: building.coordenadas, title: `Edificio ${building.id}, ${building.nombre}`,
        gmpClickable: true, map,
      });
      marker.append(createBuildingPin(building.id));
      marker.dataset.tour = 'campus-marker';
      marker.addEventListener('gmp-click', () => {
        select(building.id);
        marker.dispatchEvent(new CustomEvent('campus:building-selected', { bubbles: true, detail: building.id }));
      });
      current.set(building.id, marker);
    }
    const { south, north, west, east } = bounds.toJSON();
    const latPad = (north - south) / 4;
    const lngPad = (east - west) / 4;
    map.setOptions({ restriction: { latLngBounds: {
      south: south - latPad, north: north + latPad, west: west - lngPad, east: east + lngPad,
    } } });
    return () => {
      current.forEach(marker => { marker.map = null; });
      current.clear();
    };
  }, [map, campus, buildings]);

  function centerOnCampus() {
    if (map) {
      applyViewWithInset(map, campus.center, campus.zoom, desktopLeftInsetPx, bottomInsetPx);
    }
    onSelectBuilding(null);
  }

  useEffect(() => {
    if (!map) return;
    const target = buildings.find(building => building.id === selectedBuildingId);
    markers.current.forEach((marker, id) => {
      const selected = id === selectedBuildingId;
      marker.firstElementChild?.classList.toggle('is-active', selected);
      marker.zIndex = selected ? 500 : 0;
      marker.setAttribute('aria-pressed', String(selected));
    });
    applyViewWithInset(
      map,
      target ? target.coordenadas : campus.center,
      target ? 18 : campus.zoom,
      desktopLeftInsetPx,
      bottomInsetPx,
    );
  }, [map, campus, buildings, selectedBuildingId, bottomInsetPx, desktopLeftInsetPx]);

  return (
    <div role="region" aria-label="Mapa interactivo del campus" className={cn('relative isolate h-full w-full bg-uct-card', className)}>
      <div className="absolute inset-0">
        <div ref={container} className="size-full" />
        {(!key || failed || !map) && (
          <p
            role="status"
            style={desktopLeftInsetPx > 0 ? { paddingLeft: desktopLeftInsetPx + 20 } : undefined}
            className="absolute inset-0 grid place-content-center bg-uct-card p-5 pb-[calc(6rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] text-center text-sm text-uct-text-secondary md:pb-5"
          >
            {!key || failed ? 'Mapa no disponible. Puedes buscar salas y edificios en el directorio.' : 'Cargando mapa del campus…'}
          </p>
        )}
        {map && !failed && (
          <button type="button" onClick={centerOnCampus} aria-label="Centrar Campus en el mapa"
            className="absolute top-19 right-3 md:top-3 flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-uct-border bg-uct-card px-3 text-xs font-semibold text-uct-base-text shadow-sm focus-visible:outline-2 focus-visible:outline-uct-primary">
            <MdMyLocation className="size-4 text-uct-primary-text" aria-hidden="true" />
            <span className="hidden sm:inline">Centrar Campus</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default function CampusGoogleMap(props: CampusMapProps) {
  const { resolvedTheme } = useTheme();
  return <CampusMap key={resolvedTheme} {...props} dark={resolvedTheme === 'dark'} />;
}
