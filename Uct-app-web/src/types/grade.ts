export interface Grade {
  id: string;
  name: string;      // ej: "C1", "Solemne 1"
  value: number;     // ej: 6.5
  weight: number;    // porcentaje ej: 0.25 (25%)
  date?: string;
}

export interface CourseGrades {
  courseCode: string;
  courseName: string;
  grades: Grade[];
  average?: number;
  status: 'aprobado' | 'reprobado' | 'en_curso';
  requiredAttendance?: number; // Porcentaje mínimo requerido (ej: 75)
  currentAttendance?: number;  // Porcentaje actual del estudiante (ej: 82)
}

export interface TermGrades {
  termName: string; // ej: "Primer Semestre 2026"
  courses: CourseGrades[];
  termAverage?: number;
}
