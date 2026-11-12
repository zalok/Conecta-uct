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
  codigo: string; // ej: "CJP10_125", "CJP12_250"
  nombre: string; // ej: "CT+103 ANFIT", "CD-211"
  nombreAntiguo?: string;
  tipo?: string; // ej: "ANFIT", "SALA CATEDRA", "LAB COMPUTACION"
  piso?: string; // ej: "1", "2", "3"
  referenciaAcceso?: string;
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
