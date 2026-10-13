export type CourseStatus = 'aprobado' | 'en_curso' | 'pendiente' | 'reprobado';

export interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  status: CourseStatus;
  requirements?: string[]; // Array de códigos de curso
}

export interface Semester {
  number: number; // 1 a 10
  name: string;   // "Semestre I"
  courses: Course[];
}
