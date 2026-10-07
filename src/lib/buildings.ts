import type { Building } from '../data/campus.ts';

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

export function searchBuildings(buildings: Building[], query: string): Building[] {
  const term = normalizeSearch(query);
  return buildings.filter((building) => normalizeSearch(building.name).includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function validBuilding(building: Building, mapId: string, width: number, height: number): boolean {
  return typeof building.id === 'string' && building.id.length > 0 && building.mapId === mapId
    && typeof building.name === 'string' && building.name.trim().length > 0 && building.name.length <= 100
    && Number.isFinite(building.x) && Number.isFinite(building.y)
    && building.x >= 0 && building.x <= width && building.y >= 0 && building.y <= height
    && (building.photo === undefined || (building.photo instanceof Blob && building.photo.type.startsWith('image/')));
}
