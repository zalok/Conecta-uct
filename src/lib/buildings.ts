import type { Building } from '../data/campus.ts';

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

export function searchBuildings(buildings: Building[], query: string): Building[] {
  const term = normalizeSearch(query);
  return buildings.filter((building) => normalizeSearch(building.name).includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export interface BoundsConfig {
  minLng?: number;
  maxLng?: number;
  minLat?: number;
  maxLat?: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export function validBuilding(
  building: Building,
  mapId: string,
  boundsOrWidth: number | BoundsConfig,
  height?: number
): boolean {
  if (
    typeof building.id !== 'string' || building.id.length === 0 || building.mapId !== mapId
    || typeof building.name !== 'string' || building.name.trim().length === 0 || building.name.length > 100
    || !Number.isFinite(building.x) || !Number.isFinite(building.y)
    || (building.photo !== undefined && !(building.photo instanceof Blob && building.photo.type.startsWith('image/')))
  ) {
    return false;
  }

  if (typeof boundsOrWidth === 'number') {
    const width = boundsOrWidth;
    const h = height ?? 0;
    return building.x >= 0 && building.x <= width && building.y >= 0 && building.y <= h;
  }

  const minX = boundsOrWidth.minLng ?? boundsOrWidth.minX ?? -180;
  const maxX = boundsOrWidth.maxLng ?? boundsOrWidth.maxX ?? 180;
  const minY = boundsOrWidth.minLat ?? boundsOrWidth.minY ?? -90;
  const maxY = boundsOrWidth.maxLat ?? boundsOrWidth.maxY ?? 90;

  return building.x >= minX && building.x <= maxX && building.y >= minY && building.y <= maxY;
}

