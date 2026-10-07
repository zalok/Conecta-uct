export interface Docente {
  id: string;
  nombre: string;
  cargo: 'Profesor' | 'Jefatura de Carrera';
  unidadAcademica: string;
  email: string;
  ubicacion: string;
  buildingId?: string;
  areas: string[];
  modalidadHabitual: string;
}

export interface BloqueHorario {
  id: string;
  docenteId: string;
  fecha: string;
  fechaTexto: string;
  inicio: string;
  fin: string;
  duracionMinutos: number;
  modalidad: 'Presencial' | 'Virtual';
  disponible: boolean;
}

export interface SolicitudAtencion {
  id: string;
  docenteId: string;
  docenteNombre: string;
  docenteCargo: string;
  unidadAcademica: string;
  buildingId?: string;
  bloqueId: string;
  fechaTexto: string;
  horarioTexto: string;
  modalidad: 'Presencial' | 'Virtual';
  motivo: string;
  creadaEn: string;
  estado: 'Registrada localmente';
  simulada: true;
}

export const docentes: Docente[] = [
  {
    id: 'doc-01',
    nombre: 'Dr. Docente Ejemplo 1',
    cargo: 'Jefatura de Carrera',
    unidadAcademica: 'Ingeniería Civil en Informática',
    email: 'docente1@example.invalid',
    ubicacion: 'Campus San Juan Pablo II · Edificio CT, Oficina 302',
    buildingId: 'bld-ct',
    areas: ['Malla Curricular', 'Convalidaciones', 'Prácticas y Titulación'],
    modalidadHabitual: 'Presencial y Virtual',
  },
  {
    id: 'doc-02',
    nombre: 'Mg. Docente Ejemplo 2',
    cargo: 'Profesor',
    unidadAcademica: 'Departamento de Tecnologías de Información',
    email: 'docente2@example.invalid',
    ubicacion: 'Campus San Juan Pablo II · Edificio CT, Oficina 204',
    buildingId: 'bld-ct',
    areas: ['Bases de Datos', 'Arquitectura de Software', 'Dudas de Cátedra'],
    modalidadHabitual: 'Presencial',
  },
  {
    id: 'doc-03',
    nombre: 'Dr. Docente Ejemplo 3',
    cargo: 'Profesor',
    unidadAcademica: 'Departamento de Computación y Métodos Cuantitativos',
    email: 'docente3@example.invalid',
    ubicacion: 'Campus San Juan Pablo II · Edificio CT+, Oficina 110',
    buildingId: 'bld-ct-plus',
    areas: ['Inteligencia Artificial', 'Algoritmos y Complejidad', 'Tesis de Pregrado'],
    modalidadHabitual: 'Presencial y Virtual',
  },
  {
    id: 'doc-04',
    nombre: 'Dra. Docente Ejemplo 4',
    cargo: 'Jefatura de Carrera',
    unidadAcademica: 'Arquitectura y Urbanismo',
    email: 'docente4@example.invalid',
    ubicacion: 'Campus San Juan Pablo II · Edificio Artes y Arquitectura, Taller 4',
    buildingId: 'bld-artes-arq',
    areas: ['Orientación Académica', 'Taller de Egreso', 'Gestión Estudiantil'],
    modalidadHabitual: 'Presencial',
  },
  {
    id: 'doc-05',
    nombre: 'Mg. Docente Ejemplo 5',
    cargo: 'Profesor',
    unidadAcademica: 'Departamento de Ciencias Matemáticas y Físicas',
    email: 'docente5@example.invalid',
    ubicacion: 'Campus San Juan Pablo II · Edificio EB, Sala 105',
    buildingId: 'bld-eb',
    areas: ['Cálculo y Álgebra', 'Métodos Numéricos', 'Preparación de Exámenes'],
    modalidadHabitual: 'Presencial',
  },
];

export const bloquesHorarios: BloqueHorario[] = [
  // Bloques para Dr. Docente Ejemplo 1 (Jefatura)
  {
    id: 'blk-01',
    docenteId: 'doc-01',
    fecha: '2026-10-12',
    fechaTexto: 'Lunes 12 de Octubre',
    inicio: '10:00',
    fin: '10:30',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },
  {
    id: 'blk-02',
    docenteId: 'doc-01',
    fecha: '2026-10-12',
    fechaTexto: 'Lunes 12 de Octubre',
    inicio: '11:00',
    fin: '11:30',
    duracionMinutos: 30,
    modalidad: 'Virtual',
    disponible: true,
  },
  {
    id: 'blk-03',
    docenteId: 'doc-01',
    fecha: '2026-10-14',
    fechaTexto: 'Miércoles 14 de Octubre',
    inicio: '15:30',
    fin: '16:00',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },

  // Bloques para Mg. Docente Ejemplo 2
  {
    id: 'blk-04',
    docenteId: 'doc-02',
    fecha: '2026-10-13',
    fechaTexto: 'Martes 13 de Octubre',
    inicio: '09:30',
    fin: '10:00',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },
  {
    id: 'blk-05',
    docenteId: 'doc-02',
    fecha: '2026-10-13',
    fechaTexto: 'Martes 13 de Octubre',
    inicio: '10:30',
    fin: '11:00',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },
  {
    id: 'blk-06',
    docenteId: 'doc-02',
    fecha: '2026-10-15',
    fechaTexto: 'Jueves 15 de Octubre',
    inicio: '16:00',
    fin: '16:30',
    duracionMinutos: 30,
    modalidad: 'Virtual',
    disponible: true,
  },

  // Bloques para Dr. Docente Ejemplo 3
  {
    id: 'blk-07',
    docenteId: 'doc-03',
    fecha: '2026-10-14',
    fechaTexto: 'Miércoles 14 de Octubre',
    inicio: '14:00',
    fin: '14:30',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },
  {
    id: 'blk-08',
    docenteId: 'doc-03',
    fecha: '2026-10-16',
    fechaTexto: 'Viernes 16 de Octubre',
    inicio: '11:30',
    fin: '12:00',
    duracionMinutos: 30,
    modalidad: 'Virtual',
    disponible: true,
  },

  // Dra. Docente Ejemplo 4 NO tiene bloques (doc-04) - Criterio D2

  // Bloques para Mg. Docente Ejemplo 5
  {
    id: 'blk-09',
    docenteId: 'doc-05',
    fecha: '2026-10-13',
    fechaTexto: 'Martes 13 de Octubre',
    inicio: '11:00',
    fin: '11:30',
    duracionMinutos: 30,
    modalidad: 'Presencial',
    disponible: true,
  },
];

export const SUGERENCIAS_MOTIVOS = [
  'Dudas de cátedra o contenidos',
  'Revisión de certamen / prueba',
  'Orientación de malla o convalidación',
  'Avance de proyecto o tesis',
  'Firma de solicitud académica',
];

export const ESTADO_SOLICITUD = {
  REGISTRADA_LOCALMENTE: 'Registrada localmente',
  SIMULACION_LABEL: 'Simulación',
} as const;

export const solicitudesIniciales: SolicitudAtencion[] = [
  {
    id: 'req-demo-01',
    docenteId: 'doc-01',
    docenteNombre: 'Dr. Docente Ejemplo 1',
    docenteCargo: 'Jefatura de Carrera',
    unidadAcademica: 'Ingeniería Civil en Informática',
    buildingId: 'bld-ct',
    bloqueId: 'blk-01',
    fechaTexto: 'Lunes 12 de Octubre',
    horarioTexto: '10:00 - 10:30 hrs',
    modalidad: 'Presencial',
    motivo: 'Orientación de convalidaciones y avance de memoria de título',
    creadaEn: '06 oct 2026, 14:30',
    estado: 'Registrada localmente',
    simulada: true,
  },
  {
    id: 'req-demo-02',
    docenteId: 'doc-02',
    docenteNombre: 'Mg. Docente Ejemplo 2',
    docenteCargo: 'Profesor',
    unidadAcademica: 'Departamento de Tecnologías de Información',
    buildingId: 'bld-ct',
    bloqueId: 'blk-05',
    fechaTexto: 'Jueves 15 de Octubre',
    horarioTexto: '14:30 - 15:00 hrs',
    modalidad: 'Virtual',
    motivo: 'Dudas sobre modelo entidad-relación y consultas SQL avanzadas',
    creadaEn: '06 oct 2026, 16:15',
    estado: 'Registrada localmente',
    simulada: true,
  },
];
