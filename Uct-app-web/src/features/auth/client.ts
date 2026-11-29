import type { WeeklySchedule } from '@/types/schedule';

export type AttendanceTable = { columns: string[]; rows: string[][] };
export type AcademicCourse = { code: string; name: string; semester: number; attendance: AttendanceTable[] };
export type ProgramEvaluation = {
  date: string;
  type: string;
  grade: number | null;
  flagged?: boolean;
  gradeText: string;
  percentage: number;
  description: string;
};
export type ProgramSection = {
  section: string;
  teachers?: { name: string; participation: string }[];
  evaluations: ProgramEvaluation[];
};
export type ProgramCourseGrade = {
  code: string;
  name: string;
  semester: number;
  sections: ProgramSection[];
};
export type AcademicProgram = {
  registration: string;
  code: string;
  name: string;
  plan: string;
  admissionYear: number;
  status: string;
  courses: AcademicCourse[];
  grades?: ProgramCourseGrade[];
  schedule?: WeeklySchedule;
};
export type PortalSession = { user: { id: string; email: string; rut?: string; fullName?: string }; syncedAt: string; academics: { schemaVersion: 1; academicYear: number | null; programs: AcademicProgram[]; student?: { rut: string; fullName: string } } };

export class AuthRequestError extends Error {
  constructor(public readonly status: number, public readonly requestId?: string) { super("Authentication request failed"); }
}

function validSchedule(value: unknown): value is WeeklySchedule {
  if (!value || typeof value !== 'object') return false;
  const schedule = value as WeeklySchedule;
  const time = (value: unknown) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  return Number.isInteger(schedule.academicYear) && schedule.academicYear >= 1900 && schedule.academicYear <= 2200
    && [1, 2].includes(schedule.semester)
    && [schedule.mention, schedule.module].every(value => typeof value === 'string' && /^\d{1,6}$/.test(value))
    && typeof schedule.provisional === 'boolean' && schedule.timeZone === 'America/Santiago'
    && Array.isArray(schedule.classes) && schedule.classes.length <= 500
    && schedule.classes.every(block => block && Number.isInteger(block.dayOfWeek) && block.dayOfWeek >= 1 && block.dayOfWeek <= 6
      && [block.courseCode, block.courseName, block.section, block.group, block.periodStart, block.periodEnd, block.room, block.building, block.campus].every(value => typeof value === 'string')
      && /^[A-Z0-9_-]{2,30}$/.test(block.courseCode) && block.courseName.trim().length > 0 && block.courseName.length <= 500
      && time(block.startTime) && time(block.endTime) && block.startTime < block.endTime);
}

export function validSession(value: unknown): value is PortalSession {
  if (!value || typeof value !== "object") return false;
  const data = value as PortalSession;
  const student = data.academics?.student;
  const validRut = (value: unknown) => typeof value === "string" && /^(?:\d{1,2}(?:\.\d{3}){2}|\d{6,9})(?:-[\dKk])?$/.test(value.trim());
  const validName = (value: unknown) => typeof value === "string" && value.trim().length > 0 && value.length <= 300;
  return typeof data.user?.id === "string" && typeof data.user.email === "string"
    && (data.user.rut === undefined || validRut(data.user.rut))
    && (data.user.fullName === undefined || validName(data.user.fullName))
    && (student === undefined || (!!student && validRut(student.rut) && validName(student.fullName)))
    && typeof data.syncedAt === "string" && Number.isFinite(Date.parse(data.syncedAt))
    && data.academics?.schemaVersion === 1 && Array.isArray(data.academics.programs)
    && data.academics.programs.every(program => program && [program.registration, program.code, program.name, program.plan, program.status].every(value => typeof value === "string")
      && Number.isInteger(program.admissionYear) && (program.schedule === undefined || validSchedule(program.schedule)) && Array.isArray(program.courses)
      && program.courses.every(course => course && typeof course.code === "string" && typeof course.name === "string" && [1, 2].includes(course.semester)
        && Array.isArray(course.attendance) && course.attendance.every(table => table && Array.isArray(table.columns) && table.columns.every(column => typeof column === "string")
          && Array.isArray(table.rows) && table.rows.every(row => Array.isArray(row) && row.length === table.columns.length && row.every(cell => typeof cell === "string")))));
}

export async function authRequest(action: "login" | "session" | "logout", input?: { email: string; password: string }, signal?: AbortSignal): Promise<PortalSession | null> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 150_000);

  try {
    const response = await fetch(`/api/auth/${action}`, {
      method: action === "session" ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
      ...(input ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) } : {}),
      signal: controller.signal,
    });
    if (action === "session" && response.status === 401) return null;
    if (!response.ok) {
      let requestId: string | undefined;
      try {
        const data = await response.json();
        if (typeof data.error?.requestId === "string" && /^[a-f0-9-]{36}$/.test(data.error.requestId)) requestId = data.error.requestId;
      } catch { /* Only an opaque support reference may come from an error body. */ }
      throw new AuthRequestError(response.status, requestId);
    }
    if (action === "logout" && response.status === 204) return null;
    const data: unknown = await response.json();
    if (!validSession(data)) throw new AuthRequestError(502);
    return data;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthRequestError) {
    if (error.status === 401) return "No se pudo validar el acceso. Revisa tus credenciales e inténtalo de nuevo.";
    if (error.status === 429) return "Demasiados intentos. Espera un minuto antes de volver a intentarlo.";
    if (error.status === 400) return "Revisa el correo y la contraseña antes de volver a intentarlo.";
  }
  return "No pudimos acceder a tus datos guardados. Inténtalo de nuevo más tarde.";
}
