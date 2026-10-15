import { TermGrades } from '@/types/grade';

export const mockTermGrades: TermGrades = {
  termName: 'Primer Semestre 2026',
  termAverage: 5.8,
  courses: [
    {
      courseCode: 'INFO1124',
      courseName: 'Ingeniería de Software II',
      status: 'en_curso',
      average: 5.5,
      requiredAttendance: 75,
      currentAttendance: 88,
      grades: [
        { id: '1', name: 'Control 1', value: 6.0, weight: 0.2 },
        { id: '2', name: 'Solemne 1', value: 5.0, weight: 0.3 },
      ],
    },
    {
      courseCode: 'INFO1125',
      courseName: 'Sistemas Operativos',
      status: 'aprobado',
      average: 6.2,
      requiredAttendance: 75,
      currentAttendance: 92,
      grades: [
        { id: '3', name: 'Solemne 1', value: 6.5, weight: 0.3 },
        { id: '4', name: 'Solemne 2', value: 6.0, weight: 0.3 },
        { id: '5', name: 'Proyecto', value: 6.1, weight: 0.4 },
      ],
    },
    {
      courseCode: 'INFO1126',
      courseName: 'Base de Datos Avanzadas',
      status: 'reprobado',
      average: 3.5,
      requiredAttendance: 75,
      currentAttendance: 65,
      grades: [
        { id: '6', name: 'Control 1', value: 4.0, weight: 0.2 },
        { id: '7', name: 'Solemne 1', value: 3.0, weight: 0.3 },
        { id: '8', name: 'Solemne 2', value: 3.5, weight: 0.3 },
      ],
    },
  ],
};
