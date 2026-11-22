export type Progress = 'pending' | 'taking' | 'approved' | 'failed';

export interface Course {
  code: string;
  name: string;
  credits: number | null;
  row?: number;
}

export type Mention = 'information' | 'software';
export type Requirement = {
  allOf: string[];
  anyOf?: string[];
  mention?: Mention;
  byMention?: Record<Mention, string[]>;
  throughSemester?: number;
} | null;
export type Requirements = Record<string, Requirement>;

/** Registro que el planificador consulta sin modificarlo. */
export interface StudentRecord {
  id: string;
  mention: Mention;
  academicYear: number;
  progress: Record<string, Progress>;
  finalGrades?: Record<string, number>;
}
