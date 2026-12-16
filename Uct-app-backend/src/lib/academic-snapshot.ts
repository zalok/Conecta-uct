type AttendanceTable = { columns: string[]; rows: string[][] };

type WeeklySchedule = {
  academicYear: number; semester: number; mention: string; module: string;
  provisional: boolean; timeZone: 'America/Santiago';
  classes: {
    courseCode: string; courseName: string; section: string; group: string;
    dayOfWeek: number; startTime: string; endTime: string;
    periodStart: string; periodEnd: string; room: string; building: string; campus: string;
  }[];
};

type GradeSection = {
  section: string;
  evaluations: {
    description: string; date: string; percentage: number;
    grade: number | null; gradeText: string; flagged: boolean; type: string;
  }[];
  teachers: { name: string; participation: string }[];
};

type CourseGrades = { code: string; name: string; semester: number; sections: GradeSection[] };

type AcademicProgram = {
  registration: string; code: string; name: string; plan: string; admissionYear: number; status: string;
  courses: { code: string; name: string; semester: number; attendance: AttendanceTable[] }[];
  schedule?: WeeklySchedule;
  grades?: CourseGrades[];
  finalGrades?: Record<string, number>;
};

type StudentIdentity = { rut: string; fullName: string };

export type AcademicSnapshot = {
  schemaVersion: 1;
  academicYear: number | null;
  programs: AcademicProgram[];
  student?: StudentIdentity;
};
