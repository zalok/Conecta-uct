import { Semester } from '@/types/course';

export const mockMalla: Semester[] = [
  {
    number: 1,
    name: 'Semestre I',
    courses: [
      { id: 'c1', code: 'MAT101', name: 'Cálculo I', credits: 10, status: 'aprobado' },
      { id: 'c2', code: 'PROG101', name: 'Programación Básica', credits: 10, status: 'aprobado' },
      { id: 'c3', code: 'FIS101', name: 'Física General I', credits: 8, status: 'aprobado' },
    ],
  },
  {
    number: 2,
    name: 'Semestre II',
    courses: [
      { id: 'c4', code: 'MAT102', name: 'Cálculo II', credits: 10, status: 'aprobado', requirements: ['MAT101'] },
      { id: 'c5', code: 'PROG102', name: 'Estructuras de Datos', credits: 10, status: 'en_curso', requirements: ['PROG101'] },
      { id: 'c6', code: 'FIS102', name: 'Física General II', credits: 8, status: 'aprobado', requirements: ['FIS101'] },
    ],
  },
  {
    number: 3,
    name: 'Semestre III',
    courses: [
      { id: 'c7', code: 'MAT201', name: 'Álgebra Lineal', credits: 10, status: 'pendiente' },
      { id: 'c8', code: 'INFO201', name: 'Bases de Datos', credits: 10, status: 'pendiente', requirements: ['PROG102'] },
      { id: 'c9', code: 'INFO202', name: 'Ingeniería de Software I', credits: 10, status: 'pendiente' },
    ],
  },
];
