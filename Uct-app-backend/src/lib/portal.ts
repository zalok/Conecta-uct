import { load } from 'cheerio';
import { browserLogin, BrowserLoginError } from './portal-browser';
import type { DiagnosticStage } from './api-errors';
import { scheduleContext, scheduleRange, weeklySchedule, type WeeklySchedule } from './portal-schedule';
import { gradeSections, type CourseGrades } from './portal-grades';

const origin = 'https://estudiantes.uct.cl';
const maxBytes = 2 * 1024 * 1024;
export class PortalError extends Error {
  constructor(public readonly status: 401 | 503 = 503, public readonly stage?: DiagnosticStage, public readonly upstreamStatus?: number) { super('Portal request failed'); }
}
export type PortalCredentials = { email: string; password: string; recaptchaToken?: string };
export type AttendanceTable = { columns: string[]; rows: string[][] };
export type AcademicProgram = {
  registration: string; code: string; name: string; plan: string; admissionYear: number; status: string;
  courses: { code: string; name: string; semester: number; attendance: AttendanceTable[] }[];
  schedule?: WeeklySchedule;
  grades?: CourseGrades[];
  finalGrades?: Record<string, number>;
};
export type StudentIdentity = { rut: string; fullName: string };
export type AcademicSnapshot = { schemaVersion: 1; academicYear: number | null; programs: AcademicProgram[]; student?: StudentIdentity };
function text(value: string) { return value.replace(/\s+/g, ' ').trim(); }
function requireValue(condition: unknown, stage?: DiagnosticStage): asserts condition { if (!condition) throw new PortalError(503, stage); }

// Identity comes from the successful portal response, never from request input.
export function loginSubject(html: string): string {
  const $ = load(html);
  const match = $('body').text().match(/\bRUT\s*:\s*(\d{6,9})(?:-[\dkK])?\b/i);
  if (!match || !/Redireccionando/i.test($('title').text())) throw new PortalError(401);
  return match[1];
}
export function studentDetails(html: string, subject: string, fullRutHtml: string): StudentIdentity {
  const $ = load(html);
  $('script,style').remove();
  const cells = (label: string) => $('td[data-th]').filter((_, cell) => ($(cell).attr('data-th') ?? '').trim().toLowerCase() === label);
  const rutCells = cells('rut'), nameCells = cells('nombre');
  requireValue(rutCells.length === 1 && nameCells.length === 1, 'academic_identity');
  const overviewRut = rutCells.text().replace(/[.\s]/g, '').toUpperCase().match(/^(\d{6,9})(?:-[\dK])?$/);
  requireValue(overviewRut && overviewRut[1] === subject, 'academic_identity');
  const personal = load(fullRutHtml);
  personal('script,style').remove();
  const fullRutCells = personal('td[data-th]').filter((_, cell) => /^rut$/i.test((personal(cell).attr('data-th') ?? '').trim()));
  requireValue(fullRutCells.length === 1, 'academic_identity');
  const rut = fullRutCells.text().replace(/[.\s]/g, '').toUpperCase();
  const match = rut.match(/^(\d{6,9})-[\dK]$/);
  requireValue(match && match[1] === subject, 'academic_identity');
  const fullName = text(nameCells.text());
  requireValue(fullName.length > 0 && fullName.length <= 300 && /\p{L}/u.test(fullName), 'academic_identity');
  return { rut, fullName };
}
export function registrations(html: string, subject: string): string[] {
  const $ = load(html);
  const rut = text($('td[data-th]').filter((_, el) => /^rut$/i.test($(el).attr('data-th') ?? '')).first().text());
  requireValue(rut.replace(/\./g, '').split('-')[0] === subject, 'academic_identity');
  const optionValues = (select: ReturnType<typeof $>) => select.find('option')
    .map((_, option) => $(option).attr('value') ?? '').get().filter(value => value !== '0' && value !== '');
  // The career selector's ID varies between portal views. Identify its registration
  // values on the identity-verified page; reject ambiguous selectors rather than guessing.
  const candidates = $('select').filter((_, element) => {
    const values = optionValues($(element));
    return values.length > 0 && values.length <= 5 && values.every(value => /^\d{6,15}$/.test(value));
  });
  requireValue(candidates.length === 1, 'academic_registration_selector');
  const values = optionValues(candidates.first());
  requireValue(values.length <= 5 && values.every(value => /^\d{6,15}$/.test(value)), 'academic_registration_values');
  return [...new Set(values)];
}
export function programDetails(html: string, registration: string): Omit<AcademicProgram, 'courses'> {
  const $ = load(html);
  const row = $('tr').filter((_, el) => $(el).find('td').toArray().some(cell => text($(cell).text()) === registration)).first();
  const cells = row.find('td').map((_, cell) => text($(cell).text())).get();
  requireValue(cells.length === 6 && cells[4] === registration && /^\d+$/.test(cells[0]) && /^\d{4}$/.test(cells[3]));
  requireValue(cells[1] && cells[2] && cells[5]);
  const admissionYear = Number(cells[3]);
  requireValue(admissionYear >= 1900 && admissionYear <= 2200);
  return { registration, code: cells[0], name: cells[1], plan: cells[2], admissionYear, status: cells[5] };
}
export function courseOptions(html: string, registration: string, semester: number): { code: string; name: string }[] {
  const $ = load(html);
  const select = $('select#carr, select#asis').first();
  requireValue(select.length, 'academic_course_selector');
  requireValue(select.attr('data-registro') === registration && select.attr('data-semestre') === String(semester), 'academic_course_identity');
  const courses = select.find('option').toArray().filter(option => !['', '0'].includes($(option).attr('value') ?? '')).map(option => {
    const code = $(option).attr('value')!;
    requireValue(/^[A-Z0-9_-]{2,30}$/.test(code), 'academic_course_code');
    const label = text($(option).text());
    const name = label.startsWith(`${code} :`) ? label.slice(code.length + 2).trim() : label;
    requireValue(name.length > 0 && name.length <= 500, 'academic_course_label');
    return { code, name };
  });
  requireValue(courses.length <= 50 && new Set(courses.map(course => course.code)).size === courses.length, 'academic_course_count');
  return courses;
}
export function attendanceTables(html: string): AttendanceTable[] {
  const $ = load(html);
  const tables = $('table#asistencia, table#asistencia2');
  requireValue(tables.length);
  return tables.toArray().map(table => {
    const columns = $(table).find('thead').first().find('th').map((_, th) => text($(th).text())).get();
    requireValue(columns.length > 0 && columns.length <= 20);
    const rows = $(table).find('tbody').first().children('tr').map((_, tr) => {
      const cells = $(tr).children('td').map((_, td) => text($(td).text())).get();
      if (cells.length === 1 && $(tr).find('td[colspan]').length) return null;
      requireValue(cells.length === columns.length && cells.every(cell => cell.length <= 1000));
      return { cells };
    }).get().map(row => row.cells);
    requireValue(rows.length <= 2000);
    return { columns, rows };
  });
}
export class PortalClient {
  private session = '';
  private userAgent = '';
  private requests = 0;
  private deadline = AbortSignal.timeout(60_000);
  private async request(path: string, body?: URLSearchParams, referer = '/index2.php'): Promise<{ status: number; html: string }> {
    requireValue(path.startsWith('/') && !path.startsWith('//') && ++this.requests <= 200);
    try {
      const response = await fetch(new URL(path, origin), {
        method: body ? 'POST' : 'GET', headers: {
          Accept: 'text/html, application/json', Referer: `${origin}${referer}`,
          ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin } : { 'X-Requested-With': 'XMLHttpRequest' }),
          ...(this.session ? { Cookie: `PHPSESSID=${this.session}` } : {}),
          ...(this.userAgent ? { 'User-Agent': this.userAgent } : {}),
        }, body, redirect: 'manual', cache: 'no-store', signal: AbortSignal.any([this.deadline, AbortSignal.timeout(10_000)]),
      });
      for (const cookie of response.headers.getSetCookie()) {
        const match = cookie.match(/^PHPSESSID=([A-Za-z0-9,-]{16,128})(?:;|$)/i);
        if (match) this.session = match[1];
      }
      const declared = Number(response.headers.get('content-length'));
      requireValue(!Number.isFinite(declared) || declared <= maxBytes);
      const reader = response.body?.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      if (reader) {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            length += value.length;
            if (length > maxBytes) { await reader.cancel(); throw new PortalError(); }
            chunks.push(value);
          }
        } finally { reader.releaseLock(); }
      }
      return { status: response.status, html: Buffer.concat(chunks).toString('utf8') };
    } catch { throw new PortalError(); }
  }
  async authenticate(credentials: PortalCredentials): Promise<string> {
    if (!credentials.recaptchaToken) {
      let response: Awaited<ReturnType<typeof browserLogin>>;
      try { response = await browserLogin(credentials.email, credentials.password); }
      catch (error) { throw new PortalError(503, error instanceof BrowserLoginError ? error.stage : undefined); }
      if (response.status >= 500 || response.status === 429) throw new PortalError(503, 'browser_response');
      if (response.status !== 200 || !/^[A-Za-z0-9,-]{16,128}$/.test(response.session)) throw new PortalError(401);
      const subject = loginSubject(response.html);
      this.session = response.session;
      // Preserve the client identity associated with the PHP session during browser login.
      this.userAgent = response.userAgent;
      this.deadline = AbortSignal.timeout(60_000);
      return subject;
    }
    requireValue((await this.request('/')).status === 200);
    const response = await this.request('/validareApiLdap.php', new URLSearchParams({
      correo: credentials.email, pass: credentials.password,
      token: credentials.recaptchaToken, action: 'registro', submit: 'Ingresar',
    }));
    if (response.status !== 200 || !this.session) throw new PortalError(401);
    return loginSubject(response.html);
  }
  private async get(path: string, body?: URLSearchParams, referer?: string): Promise<string> {
    const response = await this.request(path, body, referer);
    // Never cache a login page, redirect or failed response as an empty academic result.
    if (response.status !== 200 || /action\s*=\s*['"]validareApiLdap\.php/i.test(response.html)) {
      throw new PortalError(503, undefined, response.status);
    }
    return response.html;
  }
  async snapshot(subject: string): Promise<AcademicSnapshot> {
    let stage: DiagnosticStage = 'academic_entry';
    try {
      await this.get('/index2.php');
      stage = 'academic_registrations';
      const overview = await this.get('/contenido.php?pep=2');
      const ownRegistrations = registrations(overview, subject);
      stage = 'academic_identity';
      const student = studentDetails(overview, subject, await this.get('/contenido.php?pep=7'));
      const programs: AcademicProgram[] = [];
      for (const registration of ownRegistrations) {
        stage = 'academic_program';
        const details = programDetails(await this.get(`/traer_carrera.php?${new URLSearchParams({ ben: registration })}`), registration);
        const courses: AcademicProgram['courses'] = [];
        const grades: CourseGrades[] = [];
        // Observed endpoints take a semester, not an academic year. Do not invent a year.
        for (const semester of [1, 2]) {
          const query = new URLSearchParams({ ben: registration, semestre: String(semester) });
          stage = 'academic_courses';
          const enrolled = courseOptions(await this.get(`/obtener_asignatura_asis.php?${query}`), registration, semester);
          for (const course of enrolled) {
            const attendanceQuery = new URLSearchParams({ ...Object.fromEntries(query), asig_codigo: course.code });
            stage = 'academic_attendance';
            const attendance = attendanceTables(await this.get(`/traer_asistencia.php?${attendanceQuery}`));
            courses.push({ ...course, semester, attendance });
          }
          stage = 'academic_grade_courses';
          const gradedCourses = courseOptions(await this.get(`/obtener_asignatura.php?${query}`), registration, semester);
          for (const course of gradedCourses) {
            stage = 'academic_grades';
            const gradeQuery = new URLSearchParams({ ...Object.fromEntries(query), asig_codigo: course.code });
            const sections = gradeSections(await this.get(`/traer_notas_parciales.php?${gradeQuery}`));
            grades.push({ ...course, semester, sections });
          }
        }
        stage = 'academic_schedule_context';
        const context = scheduleContext(await this.get(`/carg_acad_datos.php?${new URLSearchParams({ reg: registration })}`), details, subject);
        const range = scheduleRange();
        const parameters = new URLSearchParams({
          registro: registration, anho: String(context.academicYear), semestre: String(context.semester),
          carrera: context.career, plan: context.plan, mencion: context.mention, modulo: context.module, version: 'V', ...range,
        });
        stage = 'academic_schedule';
        const json = await this.get('/inscripcion/cursos_prog_nuevo/calendar/api/horario.php', parameters,
          '/inscripcion/cursos_prog_nuevo/calendar/horario_academico.html');
        const schedule = weeklySchedule(json, context, range.start.slice(0, 10));
        programs.push({ ...details, courses, schedule, grades });
      }
      return { schemaVersion: 1, academicYear: null, programs, student };
    } catch (error) { throw new PortalError(503, error instanceof PortalError && error.stage ? error.stage : stage,
      error instanceof PortalError ? error.upstreamStatus : undefined); }
  }
}
