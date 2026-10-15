export type AcademicStatus = 'Regular' | 'Egresado' | 'Titulado';

export interface User {
  id: string;
  rut: string;
  name: string;
  firstName: string;
  lastName: string;
  secondLastName?: string;
  program: string;
  faculty: string;
  campus: string;
  email: string;
  photoUrl?: string;
  academicStatus: AcademicStatus;
  admissionYear: number;
  currentSemester: number;
  approvedCourses: number;
  totalCourses: number;
  approvedCredits: number;
  totalCredits: number;
  gpa: number;
}
