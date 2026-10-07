import L from 'leaflet';
import { campus, type Building } from '../data/campus';

export function createBuildingMap(element: HTMLElement) {
  const bounds = L.latLngBounds([0, 0], [campus.height, campus.width]);
  const map = L.map(element, { crs: L.CRS.Simple, minZoom: -3, maxZoom: 2, maxBounds: bounds.pad(0.15), zoomAnimation: false, markerZoomAnimation: false, fadeAnimation: false });
  const image = L.imageOverlay(campus.image, bounds, { alt: 'Plano ficticio del campus, dividido en cuatro sectores.' }).addTo(map);
  const ready = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('El plano local no respondió.')), 10000);
    image.once('load', () => { window.clearTimeout(timeout); resolve(); });
    image.once('error', () => { window.clearTimeout(timeout); reject(new Error('No se pudo cargar el plano local.')); });
  });
  map.fitBounds(bounds);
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
    center(x: number, y: number) { map.panTo([y, x], { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches }); },
    reset() { map.fitBounds(bounds, { animate: false }); },
    destroy() { map.remove(); },
  };
}
