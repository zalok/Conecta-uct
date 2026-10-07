import L from 'leaflet';
import { campus, type Building } from '../data/campus';

export function createBuildingMap(element: HTMLElement) {
  const campusBounds = L.latLngBounds(
    [campus.bounds.minLat, campus.bounds.minLng],
    [campus.bounds.maxLat, campus.bounds.maxLng]
  );
  const map = L.map(element, {
    center: [campus.center.lat, campus.center.lng],
    zoom: campus.zoom,
    minZoom: campus.minZoom,
    maxZoom: campus.maxZoom,
    maxBounds: campusBounds.pad(0.2),
    zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(map);
  const ready = new Promise<void>((resolve) => {
    map.whenReady(() => resolve());
  });
  const icon = (selected = false) => L.divIcon({
    className: `building-pin${selected ? ' building-pin-selected' : ''}`,
    html: '<span aria-hidden="true">📍</span>', iconSize: [44, 44], iconAnchor: [22, 38],
  });
  const markers = new Map<string, L.Marker>();
  let draft: L.Marker | undefined;
  return {
    map, ready,
    render(buildings: Building[], onSelect: (id: string) => void, selected?: string) {
      markers.forEach((marker) => marker.remove());
      markers.clear();
      buildings.forEach((building) => {
        const marker = L.marker([building.y, building.x], { icon: icon(building.id === selected), title: building.name, alt: building.name, keyboard: true });
        marker.on('click', () => onSelect(building.id)).addTo(map);
        marker.bindTooltip(() => { const label = document.createElement('span'); label.textContent = building.name; return label; });
        markers.set(building.id, marker);
      });
    },
    showDraft(x: number, y: number, onMove: (x: number, y: number) => void) {
      draft?.remove();
      draft = L.marker([y, x], { icon: icon(true), draggable: true, title: 'Ubicación provisional', alt: 'Ubicación provisional', keyboard: false }).addTo(map);
      draft.on('dragend', () => {
        const position = draft!.getLatLng();
        onMove(position.lng, position.lat);
      });
    },
    clearDraft() { draft?.remove(); draft = undefined; },
    center(x: number, y: number) {
      map.setView([y, x], Math.max(map.getZoom(), 18), { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
    },
    reset() {
      map.setView([campus.center.lat, campus.center.lng], campus.zoom, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
    },
    destroy() { map.remove(); },
  };
}
