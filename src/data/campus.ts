// Cambiar el id al sustituir el plano: las posiciones anteriores no se migran.
export const campus = {
  id: 'campus-norte-v1',
  name: 'Campus San Juan Pablo II (Campus Norte)',
  center: { lat: -38.7028, lng: -72.5488 },
  zoom: 17,
  minZoom: 15,
  maxZoom: 19,
  bounds: {
    minLng: -72.5530,
    maxLng: -72.5450,
    minLat: -38.7060,
    maxLat: -38.7000,
  },
  // Retrocompatibilidad
  width: 1000,
  height: 700,
};

export interface Building {
  id: string;
  mapId: string;
  name: string;
  x: number;
  y: number;
  photo?: Blob;
  isDefault?: boolean;
  description?: string;
  sector?: string;
}

export const defaultBuildings: Building[] = [
  {
    id: 'bld-eb',
    mapId: campus.id,
    name: 'Edificio EB',
    x: -72.5492160156075,
    y: -38.70306623890274,
    isDefault: true,
    description: 'Aulas magnas, laboratorios de docencia y salas de estudio.',
    sector: 'Sector Central',
  },
  {
    id: 'bld-artes-arq',
    mapId: campus.id,
    name: 'Edificio Artes y Arquitectura',
    x: -72.54937974768681,
    y: -38.70377508803821,
    isDefault: true,
    description: 'Talleres de diseño, escuela de arquitectura y salas de maquetas.',
    sector: 'Sector Sur',
  },
  {
    id: 'bld-edu',
    mapId: campus.id,
    name: 'Edificio EDU',
    x: -72.54878561730638,
    y: -38.703806114554226,
    isDefault: true,
    description: 'Facultad de Educación y espacios de formación pedagógica.',
    sector: 'Sector Sur',
  },
  {
    id: 'bld-ct',
    mapId: campus.id,
    name: 'Edificio CT',
    x: -72.54818090250359,
    y: -38.702346984572074,
    isDefault: true,
    description: 'Jefatura de Carrera Civil en Informática y laboratorios de software.',
    sector: 'Sector Norte',
  },
  {
    id: 'bld-ct-plus',
    mapId: campus.id,
    name: 'Edificio CT+',
    x: -72.54754031756691,
    y: -38.701918973399394,
    isDefault: true,
    description: 'Laboratorios avanzados, investigación y postgrados en tecnología.',
    sector: 'Sector Norte',
  },
  {
    id: 'bld-veterinaria',
    mapId: campus.id,
    name: 'Edificio Veterinaria',
    x: -72.55021961181215,
    y: -38.70284491590426,
    isDefault: true,
    description: 'Escuela de Medicina Veterinaria y laboratorios clínicos.',
    sector: 'Sector Poniente',
  },
];
