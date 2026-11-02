export type CargoDocente = 'Profesor' | 'Jefatura de Carrera';

export type ModalidadAtencion = 'Presencial' | 'Virtual';

export type EstadoSolicitud =
  | 'Registrada localmente'
  | 'Pendiente en Google'
  | 'Enviada'
  | 'Confirmada'
  | 'Declinada por docente'
  | 'Reprogramada por docente'
  | 'Cancelada';

export interface Docente {
  id: string;
  nombre: string;
  cargo: CargoDocente;
  unidadAcademica: string;
  email: string;
  ubicacion: string;
  buildingId?: string;
  areas: string[];
  modalidadHabitual: string;
  googleCalendarUrl?: string | null;
}

export interface BloqueHorario {
  id: string;
  docenteId: string;
  fecha: string;
  fechaTexto: string;
  inicio: string;
  fin: string;
  duracionMinutos: number;
  modalidad: ModalidadAtencion;
  disponible: boolean;
  unixTimestamp?: number;
}

export interface SolicitudAtencion {
  id: string;
  docenteId: string;
  docenteNombre: string;
  docenteCargo: CargoDocente;
  unidadAcademica: string;
  buildingId?: string;
  bloqueId: string;
  fechaTexto: string;
  horarioTexto: string;
  modalidad: ModalidadAtencion;
  motivo: string;
  creadaEn: string;
  estado: EstadoSolicitud;
  sincronizadaConGoogle?: boolean;
  ultimaSincronizacion?: string;
  googleEventId?: string;
  reprogramadaPorDocente?: boolean;
  simulada: true;
  fechaIso?: string;
  horaInicio?: string;
  horaFin?: string;
  docenteEmail?: string;
  ubicacion?: string;
  googleCalendarSyncUrl?: string;
  estudianteNombre?: string;
  estudianteEmail?: string;
  estudianteCarrera?: string;
  estudianteRut?: string;
}
