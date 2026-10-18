export type AttendanceTable = { columns: string[]; rows: string[][] };
export type AcademicCourse = { code: string; name: string; semester: number; attendance: AttendanceTable[] };
export type AcademicProgram = { registration: string; code: string; name: string; plan: string; admissionYear: number; status: string; courses: AcademicCourse[] };
export type PortalSession = { user: { id: string; email: string }; syncedAt: string; academics: { schemaVersion: 1; academicYear: number | null; programs: AcademicProgram[] } };

export class AuthRequestError extends Error {
  constructor(public readonly status: number, public readonly requestId?: string) { super("Authentication request failed"); }
}

export function validSession(value: unknown): value is PortalSession {
  if (!value || typeof value !== "object") return false;
  const data = value as PortalSession;
  return typeof data.user?.id === "string" && typeof data.user.email === "string"
    && typeof data.syncedAt === "string" && Number.isFinite(Date.parse(data.syncedAt))
    && data.academics?.schemaVersion === 1 && Array.isArray(data.academics.programs)
    && data.academics.programs.every(program => program && [program.registration, program.code, program.name, program.plan, program.status].every(value => typeof value === "string")
      && Number.isInteger(program.admissionYear) && Array.isArray(program.courses)
      && program.courses.every(course => course && typeof course.code === "string" && typeof course.name === "string" && [1, 2].includes(course.semester)
        && Array.isArray(course.attendance) && course.attendance.every(table => table && Array.isArray(table.columns) && table.columns.every(column => typeof column === "string")
          && Array.isArray(table.rows) && table.rows.every(row => Array.isArray(row) && row.length === table.columns.length && row.every(cell => typeof cell === "string")))));
}

export async function authRequest(action: "login" | "session" | "logout", input?: { email: string; password: string; refresh: boolean }, signal?: AbortSignal): Promise<PortalSession | null> {
  const response = await fetch(`/api/auth/${action}`, {
    method: action === "session" ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
    ...(input ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) } : {}),
    signal: AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(150_000)]),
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
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthRequestError) {
    if (error.status === 401) return "No se pudo validar el acceso. Revisa tus credenciales e inténtalo de nuevo.";
    if (error.status === 429) return "Demasiados intentos. Espera un minuto antes de volver a intentarlo.";
    if (error.status === 400) return "Revisa el correo y la contraseña antes de volver a intentarlo.";
  }
  return "No pudimos completar la solicitud al portal. Inténtalo de nuevo más tarde.";
}
