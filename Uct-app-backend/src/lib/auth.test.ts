import { afterEach, expect, spyOn, test } from 'bun:test';
import { handleAuth } from './auth';
import { backendConfig, type Account } from './academic-store';
import { attendanceTables, courseOptions, loginSubject, programDetails, registrations, studentDetails } from './portal';

const origin = 'http://localhost:3001';
const originalEnv = { ...process.env };
const log = spyOn(console, 'error').mockImplementation(() => {});
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>> | undefined;
let loginNumber = 0;
const subject = '12345678';
const registration = '2099000001';
const fullName = 'Estudiante de Prueba';
const personalInfo = '<table><tr><td data-th="Rut">12345678-5</td></tr></table>';
const overview = `<table><tr><td data-th="Rut">12.345.678-5</td><td data-th="Nombre">${fullName}</td></tr></table><select id="carr"><option value="0">Elegir</option><option value="${registration}">Carrera de prueba</option></select>`;
const career = `<table><tr><td>100</td><td>Ingeniería de prueba</td><td>3</td><td>2099</td><td>${registration}</td><td>REGULAR</td></tr></table>`;
const success = `<title>Redireccionando</title><body>RUT: ${subject}</body>`;
const attendance = '<table id="asistencia"><thead><tr><th>Fecha</th><th>Asistencia</th></tr></thead><tbody><tr><td>01/04/2099</td><td>Presente</td></tr></tbody></table>';
const grades = `<h2>Notas <span>Sección 1</span></h2>
  <table id="notas_parciales"><thead><tr><th>Descripcion</th><th>Fecha</th><th>Porcentaje</th><th>Nota</th><th>Tipo Evaluacion</th></tr></thead>
  <tbody><tr><td>Prueba ficticia</td><td>01-04-2099</td><td>40</td><td>6,0</td><td>PRUEBA</td></tr></tbody></table>
  <div class="item2"><div class="heading2">Ver Docentes Sección 1</div><div class="contents2"><table>
  <thead><tr><th>Nombre</th><th>Participacion</th></tr></thead><tbody><tr><td>Docente ficticio</td><td>TITULAR</td></tr></tbody></table></div></div>`;
const loadPage = Object.entries({ registro: registration, rut: subject, anho: '2099', semestre: '2', carr_code: '100', plan_code: '3', men_code: '0' })
  .map(([name, value]) => `<input name="${name}" value="${value}">`).join('')
  + `<script>iframe.contentWindow.postMessage({registro_alu:"${registration}",anho:"2099",semestre:"2",carr_alu:"100",plan_alu:"3",men_alu:"0",modulo:"178"}, "https://estudiantes.uct.cl");</script>`;
function options(semester: number) {
  return `<select id="carr" data-registro="${registration}" data-semestre="${semester}"><option value="0">Elegir</option>${semester === 1 ? '<option value="INFO0001">INFO0001 : Curso de prueba</option>' : ''}</select>`;
}
function configure() {
  process.env.AUTH_ORIGIN = origin;
  process.env.SUPABASE_URL = 'https://db.example.com';
  process.env.SUPABASE_SECRET_KEY = 'server-only-secret';
}
function login(extra: Record<string, unknown> = {}, cookie?: string) {
  return new Request(`${origin}/api/auth/login`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify({ email: `demo${++loginNumber}@alu.uct.cl`, password: 'password-secret', recaptchaToken: 'captcha-secret', ...extra }),
  });
}
function mockServices() {
  configure();
  let account: Account | null = null;
  let sessionHash = '';
  let failAttendance = false;
  let rejectLogin = false;
  let portalMismatch = false;
  let failSchedule = false;
  let emptySchedule = false;
  let invalidScheduleContext = false;
  let failGrades = false;
  let emptyGradeCourses = false;
  let missingName = false;
  const requests: { url: URL; method: string; body: string; cookie: string }[] = [];
  fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    const method = init?.method ?? 'GET';
    const body = init?.body?.toString() ?? '';
    requests.push({ url, method, body, cookie: new Headers(init?.headers).get('Cookie') ?? '' });
    if (url.hostname === 'estudiantes.uct.cl') {
      if (url.pathname === '/') return new Response('<html>login</html>', { headers: { 'Set-Cookie': 'PHPSESSID=initialsession12345678; Path=/' } });
      if (url.pathname === '/validareApiLdap.php') {
        expect(new URLSearchParams(body).get('action')).toBe('registro');
        return new Response(rejectLogin ? '<title>Error</title>' : success, { headers: { 'Set-Cookie': 'PHPSESSID=renewedsession12345678; Path=/' } });
      }
      if (url.pathname === '/index2.php') return new Response('<html>Inicio autenticado</html>');
      if (url.pathname === '/contenido.php') {
        if (url.searchParams.get('pep') === '7') return new Response(personalInfo);
        return new Response(portalMismatch ? overview.replace('12.345.678', '87.654.321') : missingName ? overview.replace(fullName, '') : overview);
      }
      if (url.pathname === '/traer_carrera.php') return new Response(career);
      if (url.pathname === '/obtener_asignatura_asis.php') return new Response(options(Number(url.searchParams.get('semestre'))).replace('id="carr"', 'id="asis"'));
      if (url.pathname === '/obtener_asignatura.php') {
        const semester = Number(url.searchParams.get('semestre'));
        return new Response(emptyGradeCourses ? options(semester).replace(/<option value="INFO0001">.*?<\/option>/, '')
          : options(semester).replace('value="0">Elegir</option>', 'value="0">Elegir</option><option value="INFO0002">INFO0002 : Otro curso ficticio</option>'));
      }
      if (url.pathname === '/traer_notas_parciales.php') {
        expect(url.searchParams.get('ben')).toBe(registration);
        expect(['INFO0001', 'INFO0002']).toContain(url.searchParams.get('asig_codigo') ?? '');
        expect([...url.searchParams.keys()].sort()).toEqual(['asig_codigo', 'ben', 'semestre']);
        return failGrades ? new Response(null, { status: 401 }) : new Response(grades);
      }
      if (url.pathname === '/traer_asistencia.php') return failAttendance ? new Response(null, { status: 303, headers: { Location: '/index.php' } }) : new Response(attendance);
      if (url.pathname === '/carg_acad_datos.php') {
        expect(url.searchParams.get('reg')).toBe(registration);
        return new Response(invalidScheduleContext ? loadPage.replace('rut" value="12345678', 'rut" value="87654321') : loadPage);
      }
      if (url.pathname === '/inscripcion/cursos_prog_nuevo/calendar/api/horario.php') {
        expect(method).toBe('POST');
        const parameters = new URLSearchParams(body);
        expect(Object.fromEntries(parameters)).toMatchObject({ registro: registration, anho: '2099', semestre: '2', carrera: '100', plan: '3', mencion: '0', modulo: '178', version: 'V' });
        expect(new Headers(init?.headers).get('Referer')).toBe('https://estudiantes.uct.cl/inscripcion/cursos_prog_nuevo/calendar/horario_academico.html');
        expect(new Headers(init?.headers).get('Origin')).toBe('https://estudiantes.uct.cl');
        if (failSchedule) return new Response(null, { status: 401 });
        const anchor = parameters.get('start')!.slice(0, 10);
        return Response.json(emptySchedule ? [] : [{
          resourceId: '3', start: `${anchor}T09:00`, end: `${anchor}T10:20`,
          extendedProps: { asig_codigo: 'INFO0001', asig_nombre: 'Curso de prueba', dia: 'MI', seccion: '1', grupo: '0', per_inicio: '1) 09:00  ', per_fin: '2) 10:20 ', sala: 'Sala de prueba', edificio: 'Edificio de prueba', campus: 'Campus de prueba' },
        }]);
      }
    }
    if (url.hostname === 'db.example.com') {
      expect(new Headers(init?.headers).get('apikey')).toBe('server-only-secret');
      if (url.pathname === '/rest/v1/portal_accounts') {
        if (method === 'GET') return Response.json(account ? [account] : []);
        const data = JSON.parse(body);
        const row = Array.isArray(data) ? data[0] : data;
        account = { id: '00000000-0000-4000-8000-000000000001', portal_subject: subject, ...account, ...row };
        return new Response(null, { status: 204 });
      }
      if (url.pathname === '/rest/v1/portal_sessions') {
        if (method === 'POST') {
          const data = JSON.parse(body);
          expect(data.token_hash).toMatch(/^[a-f0-9]{64}$/);
          expect(data).not.toHaveProperty('token');
          sessionHash = data.token_hash;
          return new Response(null, { status: 201 });
        }
        if (method === 'GET') return Response.json(url.searchParams.get('token_hash') === `eq.${sessionHash}` && sessionHash ? [{ account }] : []);
        if (method === 'DELETE') {
          if (url.searchParams.get('token_hash') === `eq.${sessionHash}`) sessionHash = '';
          return new Response(null, { status: 204 });
        }
      }
    }
    throw new Error('Unexpected request');
  }) as typeof fetch);
  return { requests, get account() { return account; }, failAttendance() { failAttendance = true; }, rejectLogin() { rejectLogin = true; }, mismatch() { portalMismatch = true; },
    failSchedule() { failSchedule = true; }, emptySchedule() { emptySchedule = true; },
    invalidScheduleContext() { invalidScheduleContext = true; },
    legacySnapshot() { for (const program of account!.snapshot.programs) delete program.schedule; },
    legacyGrades() { for (const program of account!.snapshot.programs) delete program.grades; },
    failGrades() { failGrades = true; }, emptyGradeCourses() { emptyGradeCourses = true; },
    legacyStudent() { delete account!.snapshot.student; }, missingName() { missingName = true; },
  };
}
afterEach(() => {
  for (const key of ['AUTH_ORIGIN', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']) {
    if (originalEnv[key] === undefined) delete process.env[key]; else process.env[key] = originalEnv[key];
  }
  fetchSpy?.mockRestore(); fetchSpy = undefined; log.mockClear();
});

test('parsers enforce portal identity, registration, semester and complete attendance tables', () => {
  expect(loginSubject(success)).toBe(subject);
  expect(() => loginSubject('<title>Login</title><body>RUT: 12345678</body>')).toThrow();
  expect(registrations(overview, subject)).toEqual([registration]);
  expect(registrations(overview.replace('id="carr"', 'id="otra_carrera"') + '<select><option value="2099">Año</option></select>', subject)).toEqual([registration]);
  expect(() => registrations(overview + `<select><option value="2099000002">Otra selección ambigua</option></select>`, subject)).toThrow();
  expect(() => registrations(overview, '87654321')).toThrow();
  expect(programDetails(career, registration).code).toBe('100');
  expect(() => programDetails(career, '2099000002')).toThrow();
  expect(courseOptions(options(1), registration, 1)).toEqual([{ code: 'INFO0001', name: 'Curso de prueba' }]);
  expect(courseOptions(options(2), registration, 2)).toEqual([]);
  expect(() => courseOptions('<html>Login</html>', registration, 1)).toThrow();
  expect(() => courseOptions(options(1), registration, 2)).toThrow();
  expect(attendanceTables(attendance)[0].rows).toEqual([['01/04/2099', 'Presente']]);
  expect(attendanceTables(attendance.replace(/<tr><td>.*?<\/tr>/, ''))[0].rows).toEqual([]);
  expect(() => attendanceTables('<html>Not authenticated</html>')).toThrow();
});
test('configuration rejects missing secrets and nonlocal HTTP origins', () => {
  expect(backendConfig({})).toBeNull();
  const env = { AUTH_ORIGIN: origin, SUPABASE_URL: 'https://db.example.com', SUPABASE_SECRET_KEY: 'secret' };
  expect(backendConfig(env)).not.toBeNull();
  for (const unsafe of ['http://example.com', 'https://user:password@example.com', 'https://example.com/path']) {
    expect(backendConfig({ ...env, AUTH_ORIGIN: unsafe })).toBeNull();
  }
});
test('first login imports complete data, subsequent login uses cache, sessions are hashed and revocable', async () => {
  const mock = mockServices();
  const first = await handleAuth(login());
  expect(first.status).toBe(200);
  const result = await first.json();
  expect(result.academics.programs[0].registration).toBe(registration);
  expect(result.academics.programs[0].courses[0].attendance[0].rows[0][1]).toBe('Presente');
  expect(result.academics.academicYear).toBeNull();
  expect(result.user).toMatchObject({ rut: '12345678-5', fullName });
  expect(result.academics.student).toEqual({ rut: '12345678-5', fullName });
  expect(mock.account?.snapshot.student).toEqual(result.academics.student);
  expect(result.academics.programs[0].schedule).toMatchObject({ academicYear: 2099, semester: 2, timeZone: 'America/Santiago', classes: [{ dayOfWeek: 3, startTime: '09:00', endTime: '10:20' }] });
  expect(result.academics.programs[0].grades).toHaveLength(3);
  expect(result.academics.programs[0].grades[0]).toMatchObject({ code: 'INFO0002', semester: 1,
    sections: [{ section: '1', teachers: [{ name: 'Docente ficticio', participation: 'TITULAR' }], evaluations: [{ grade: 6, percentage: 40 }] }],
  });
  const cookie = first.headers.getSetCookie()[0].split(';')[0];
  expect(first.headers.getSetCookie()[0]).toMatch(/HttpOnly/);
  expect(first.headers.getSetCookie()[0]).toMatch(/SameSite=Lax/i);
  expect(JSON.stringify(result)).not.toMatch(/PHPSESSID|password-secret|captcha-secret|server-only-secret|renewedsession/);
  expect(JSON.stringify(mock.account)).not.toMatch(/password-secret|captcha-secret|renewedsession/);
  const academicRequests = mock.requests.filter(req => req.url.hostname === 'estudiantes.uct.cl' && !['/', '/validareApiLdap.php'].includes(req.url.pathname)).length;
  expect(mock.requests.find(req => req.url.pathname === '/traer_carrera.php')?.cookie).toContain('renewedsession12345678');
  const second = await handleAuth(login({}, cookie));
  expect(second.status).toBe(200);
  expect(mock.requests.filter(req => req.url.hostname === 'estudiantes.uct.cl' && !['/', '/validareApiLdap.php'].includes(req.url.pathname))).toHaveLength(academicRequests);
  const secondCookie = second.headers.getSetCookie()[0].split(';')[0];
  expect(secondCookie).not.toBe(cookie);
  const session = await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: secondCookie } }));
  expect(session.status).toBe(200);
  expect(await session.json()).toEqual(result);
  const logout = await handleAuth(new Request(`${origin}/api/auth/logout`, { method: 'POST', headers: { Origin: origin, Cookie: secondCookie } }));
  expect(logout.status).toBe(204);
  expect(logout.headers.getSetCookie()[0]).toContain('Max-Age=0');
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: secondCookie } }))).status).toBe(401);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/password-secret|captcha-secret|renewedsession/);
});
test('failed import and failed refresh never store partial data or replace the existing snapshot', async () => {
  const mock = mockServices();
  mock.failAttendance();
  expect((await handleAuth(login())).status).toBe(503);
  expect(JSON.parse(log.mock.calls.at(-1)![0] as string).stage).toBe('academic_attendance');
  expect(JSON.parse(log.mock.calls.at(-1)![0] as string).upstreamStatus).toBe(303);
  expect(mock.account).toBeNull();
});
test('portal identity mismatch cannot bind another student to an account', async () => {
  const mock = mockServices(); mock.mismatch();
  expect((await handleAuth(login())).status).toBe(503);
  expect(mock.account).toBeNull();
});

test('student names come from the identity-verified portal page and preserve normalized text', () => {
  expect(studentDetails(overview, subject, personalInfo)).toEqual({ rut: '12345678-5', fullName });
  expect(studentDetails(overview.replace(fullName, '  Estudiante\n de   Prueba  '), subject, personalInfo).fullName).toBe(fullName);
  expect(studentDetails(overview.replace('12.345.678-5', subject), subject, personalInfo).rut).toBe('12345678-5');
  expect(studentDetails(overview, subject, personalInfo.replace('12345678-5', '12.345.678-k')).rut).toBe('12345678-K');
  for (const info of [personalInfo.replace('12345678-5', subject), personalInfo.replace('12345678-5', '87654321-K'), '<html>Login</html>']) {
    expect(() => studentDetails(overview, subject, info)).toThrow();
  }
  for (const page of [overview.replace(fullName, ''), overview.replace('12.345.678-5', '87.654.321-K'), overview.replace('</tr>', '<td data-th="Nombre">Otro nombre</td></tr>'), overview.replace(fullName, 'x'.repeat(301))]) {
    expect(() => studentDetails(page, subject, personalInfo)).toThrow();
  }
});

test('legacy student caches upgrade once and a missing name preserves the previous full snapshot', async () => {
  const mock = mockServices();
  const first = await handleAuth(login());
  expect(first.status).toBe(200);
  const firstCookie = first.headers.getSetCookie()[0].split(';')[0];
  mock.legacyStudent();
  const legacy = await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: firstCookie } }));
  expect(legacy.status).toBe(200);
  const legacyUser = (await legacy.json()).user;
  expect(legacyUser.rut).toBe(subject);
  expect(legacyUser).not.toHaveProperty('fullName');
  const cookie = (await handleAuth(login({}, firstCookie))).headers.getSetCookie()[0].split(';')[0];
  expect(mock.account?.snapshot.student).toEqual({ rut: '12345678-5', fullName });
  const before = mock.requests.filter(request => request.url.pathname === '/contenido.php').length;
  const cached = await handleAuth(login({}, cookie));
  expect(cached.status).toBe(200);
  expect(mock.requests.filter(request => request.url.pathname === '/contenido.php')).toHaveLength(before);
  const cachedCookie = cached.headers.getSetCookie()[0].split(';')[0];
  const restored = await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: cachedCookie } }));
  expect((await restored.json()).user).toMatchObject({ rut: '12345678-5', fullName });
  const previous = JSON.stringify(mock.account);
  mock.missingName();
  expect((await handleAuth(login({ refresh: true }))).status).toBe(503);
  expect(JSON.stringify(mock.account)).toBe(previous);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/Estudiante de Prueba|12345678/);
});

test('legacy snapshots import schedules once, then use cache without repeating portal queries', async () => {
  const mock = mockServices();
  expect((await handleAuth(login())).status).toBe(200);
  mock.legacySnapshot();
  const count = () => mock.requests.filter(request => request.url.pathname.endsWith('/api/horario.php')).length;
  const before = count();
  expect((await handleAuth(login())).status).toBe(200);
  expect(mock.account?.snapshot.programs[0].schedule?.classes).toHaveLength(1);
  expect(count()).toBe(before + 1);
  expect((await handleAuth(login())).status).toBe(200);
  expect(count()).toBe(before + 1);
});

test('schedule failures preserve the previous snapshot, while a valid empty schedule can be cached', async () => {
  const mock = mockServices();
  mock.emptySchedule();
  expect((await handleAuth(login())).status).toBe(200);
  expect(mock.account?.snapshot.programs[0].schedule?.classes).toEqual([]);
  const before = JSON.stringify(mock.account);
  mock.failSchedule();
  const response = await handleAuth(login({ refresh: true }));
  expect(response.status).toBe(503);
  expect(JSON.parse(log.mock.calls.at(-1)![0] as string)).toMatchObject({ stage: 'academic_schedule', upstreamStatus: 401 });
  expect(JSON.stringify(mock.account)).toBe(before);
});

test('legacy grade caches upgrade once and failed grade refresh keeps the complete previous snapshot', async () => {
  const mock = mockServices();
  expect((await handleAuth(login())).status).toBe(200);
  mock.legacyGrades();
  const count = () => mock.requests.filter(request => request.url.pathname === '/traer_notas_parciales.php').length;
  const before = count();
  expect((await handleAuth(login())).status).toBe(200);
  expect(count()).toBe(before + 3);
  expect((await handleAuth(login())).status).toBe(200);
  expect(count()).toBe(before + 3);
  const previous = JSON.stringify(mock.account);
  mock.failGrades();
  expect((await handleAuth(login({ refresh: true }))).status).toBe(503);
  expect(JSON.parse(log.mock.calls.at(-1)![0] as string)).toMatchObject({ stage: 'academic_grades', upstreamStatus: 401 });
  expect(JSON.stringify(mock.account)).toBe(previous);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/Prueba ficticia|Docente ficticio|password-secret|captcha-secret|renewedsession/);
});

test('an empty grade-course list is cached without repeating the import on every login', async () => {
  const mock = mockServices();
  mock.emptyGradeCourses();
  expect((await handleAuth(login())).status).toBe(200);
  expect(mock.account?.snapshot.programs[0].grades).toEqual([]);
  const count = () => mock.requests.filter(request => request.url.pathname === '/obtener_asignatura.php').length;
  expect(count()).toBe(2);
  expect((await handleAuth(login())).status).toBe(200);
  expect(count()).toBe(2);
  expect(mock.requests.some(request => request.url.pathname === '/traer_notas_parciales.php')).toBe(false);
});

test('a mismatched schedule context cannot trigger a timetable query or persist a snapshot', async () => {
  const mock = mockServices();
  mock.invalidScheduleContext();
  expect((await handleAuth(login())).status).toBe(503);
  expect(JSON.parse(log.mock.calls.at(-1)![0] as string).stage).toBe('academic_schedule_context');
  expect(mock.requests.some(request => request.url.pathname.endsWith('/api/horario.php'))).toBe(false);
  expect(mock.account).toBeNull();
});
test('credentials are verified even when a snapshot exists and invalid logins create no session', async () => {
  const mock = mockServices();
  expect((await handleAuth(login())).status).toBe(200);
  const previous = JSON.stringify(mock.account);
  mock.failAttendance();
  expect((await handleAuth(login({ refresh: true }))).status).toBe(503);
  expect(JSON.stringify(mock.account)).toBe(previous);
  mock.rejectLogin();
  const failed = await handleAuth(login());
  expect(failed.status).toBe(401);
  expect(failed.headers.getSetCookie()).toHaveLength(0);
});
test('auth rejects arbitrary IDs, wrong origins, raw portal cookies and removed OAuth routes', async () => {
  const mock = mockServices();
  expect((await handleAuth(login({ userId: 'forged' }))).status).toBe(400);
  expect((await handleAuth(login({ email: 'demo@gmail.com' }))).status).toBe(400);
  const wrongOrigin = login(); wrongOrigin.headers.set('Origin', 'https://evil.example');
  expect((await handleAuth(wrongOrigin)).status).toBe(400);
  expect((await handleAuth(new Request(`${origin}/api/auth/session`, { headers: { Cookie: 'PHPSESSID=renewedsession12345678' } }))).status).toBe(401);
  for (const path of ['google', 'callback']) expect((await handleAuth(new Request(`${origin}/api/auth/${path}`))).status).toBe(404);
  const wrongMethod = await handleAuth(new Request(`${origin}/api/auth/login`));
  expect(wrongMethod.status).toBe(405); expect(wrongMethod.headers.get('Allow')).toBe('POST');
  expect(mock.requests).toHaveLength(0);
});
