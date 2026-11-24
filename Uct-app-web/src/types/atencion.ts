export type CargoDocente = 'Profesor' | 'Jefatura de Carrera';

export type ModalidadAtencion = 'Presencial' | 'Virtual';

export type AppointmentCanonicalStatus =
  | 'pending'
  | 'confirmed'
  | 'rescheduled'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'expired';

export interface EventoTrazaSolicitud {
  id: number;
  fromStatus: AppointmentCanonicalStatus | null;
  toStatus: AppointmentCanonicalStatus;
  actorType: 'student' | 'teacher' | 'system';
  source: 'student_ui' | 'google_rsvp' | 'google_slots' | 'clock';
  note?: string | null;
  occurredAt: string;
}

export type EstadoSolicitud =
  | 'Registrada localmente'
  | 'Pendiente en Google'
  | 'Enviada'
  | 'Confirmada'
  | 'Declinada por docente'
  | 'Reprogramada por docente'
  | 'Realizada'
  | 'Sin respuesta'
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
  simulada?: boolean;
  fechaIso?: string;
  horaInicio?: string;
  horaFin?: string;
  startsAtIso?: string;
  endsAtIso?: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  eventos?: EventoTrazaSolicitud[];
  docenteEmail?: string;
  ubicacion?: string;
  googleCalendarSyncUrl?: string;
  estudianteNombre?: string;
  estudianteEmail?: string;
  estudianteCarrera?: string;
  estudianteRut?: string;
}
