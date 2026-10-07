import type { Progress } from '../lib/planner';
import type { Mention } from './prerequisites';

/** Expediente ficticio: simula una respuesta de BD sin servicios externos. */
export interface StudentRecord {
  id: string;
  mention: Mention;
  academicYear: number;
  progress: Record<string, Progress>;
}

export const demoStudent: StudentRecord = {
  id: 'alumno-demo',
  mention: 'software',
  academicYear: 2,
  progress: {},
};

export async function loadStudentRecord(): Promise<StudentRecord> {
  await new Promise<void>((resolve) => window.setTimeout(resolve, 350));
  return { ...demoStudent, progress: { ...demoStudent.progress } };
}
