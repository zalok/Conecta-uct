import type { PortalSession } from '@/features/auth/client';
import type { Progress, StudentRecord } from '@/types/malla';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';

export function getStudentRecordForSession(session?: PortalSession | null): StudentRecord {
  if (!session) return demoStudent;

  const program = session.academics.programs[0];
  if (!program) return demoStudent;

  const admissionYear = program.admissionYear || 2020;
  const currentYear = session.academics.academicYear || 2026;
  const yearDiff = Math.max(1, currentYear - admissionYear + 1);

  // Semestres que se consideran aprobados según el año de ingreso
  // Año 1 (2026): 0 semestres previos
  // Año 3 (2023): semestres 1 a 4 previos
  // Año 5 (2020): semestres 1 a 8 previos
  const maxApprovedSemester = admissionYear >= 2026 ? 0 : admissionYear === 2023 ? 4 : 8;

  const progress: Record<string, Progress> = {};

  // Inicializar todos los ramos como pending
  semesters.forEach(({ courses }) => {
    courses.forEach(c => {
      progress[c.code] = 'pending';
    });
  });

  // Marcar aprobados los semestres anteriores
  semesters.forEach(({ semester, courses }) => {
    if (semester <= maxApprovedSemester) {
      courses.forEach(c => {
        progress[c.code] = 'approved';
      });
    }
  });

  // Identificar ramos que está cursando activamente según su snapshot
  const takingCodes = new Set<string>();

  program.grades?.forEach(g => {
    if (g.code) takingCodes.add(g.code);
  });

  program.schedule?.classes?.forEach(c => {
    if (c.courseCode) takingCodes.add(c.courseCode);
  });

  // Si no tenía grades ni schedule explícito en snapshot (ej: novato recién ingresado), asignar los de su semestre
  if (takingCodes.size === 0) {
    const targetSem = admissionYear >= 2026 ? 1 : admissionYear === 2023 ? 5 : 9;
    const currentSem = semesters.find(s => s.semester === targetSem);
    currentSem?.courses.forEach(c => takingCodes.add(c.code));
  }

  takingCodes.forEach(code => {
    progress[code] = 'taking';
  });

  return {
    id: session.user.id || 'alumno-sesion',
    mention: 'software',
    academicYear: Math.min(yearDiff, 5),
    progress,
  };
}
