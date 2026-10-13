export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface GeoBounds {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

export interface Campus {
  id: string;
  nombre: string;
  center: GeoCoordinates;
  zoom: number;
  bounds: GeoBounds;
}

export interface Edificio {
  id: string;
  campusId: string;
  nombre: string;
  codigoCorto: string;
  coordenadas: GeoCoordinates;
  descripcion: string;
  sector: string;
}

export interface Piso {
  id: string;
  edificioId: string;
  nivel: string; // ej: "Piso 1", "Piso 2", "Subterráneo"
  tienePlano: boolean;
  planoId?: string;
}

export interface Sala {
  id: string;
  pisoId: string;
  edificioId: string;
  campusId: string;
  codigo: string; // ej: "S-204", "CT-101", "EB-105"
  nombre: string; // ej: "Laboratorio de Computación 2"
  referenciaAcceso?: string; // ej: "Acceso poniente, subir escalera al 2do piso, a la derecha"
  capacidad?: number;
  tienePlano: boolean;
  coordenadasPlano?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface PlanoPiso {
  id: string;
  pisoId: string;
  edificioId: string;
  formato: 'svg' | 'image';
  ancho: number;
  alto: number;
  elementos: Array<{
    salaId: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}
