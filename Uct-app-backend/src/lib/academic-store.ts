import { createClient } from '@supabase/supabase-js';
import type { AcademicSnapshot } from './portal';
export type Account = { id: string; portal_subject: string; email: string; snapshot: AcademicSnapshot; synced_at: string };
export type BackendConfig = { origin: string; supabaseUrl: string; secret: string };
export function backendConfig(env: Record<string, string | undefined> = process.env): BackendConfig | null {
  try {
    const origin = new URL(env.AUTH_ORIGIN ?? '');
    const supabase = new URL(env.SUPABASE_URL ?? '');
    const secret = env.SUPABASE_SECRET_KEY?.trim();
    for (const url of [origin, supabase]) {
      if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    }
    return secret ? { origin: origin.origin, supabaseUrl: supabase.origin, secret } : null;
  } catch { return null; }
}
// Server-only client: these tables grant no direct anon/authenticated access.
export function academicStore(config: BackendConfig) {
  const client = createClient(config.supabaseUrl, config.secret, {
    db: { schema: 'synthetic' },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) })) as typeof fetch },
  });
  const fields = 'id,portal_subject,email,snapshot,synced_at';
  return {
    async malla(account: Account) {
      const program = account.snapshot.programs.find(({ code, plan }) => code === '154' && plan === '3');
      if (!program) return null;
      const [prerequisites, catalog] = await Promise.all([
        client.schema('public').from('prerrequisitos_malla')
          .select('asig_codigo,asig_codigo_prerrec,men_codigo', { count: 'exact' })
          .eq('carr_codigo', 154).eq('plan_codigo', 3).eq('prea_vigente', 'S'),
        client.from('malla_plan_courses')
          .select('semester,position,display_row,requirement,courses!inner(course_code,name,credits)', { count: 'exact' })
          .eq('courses.program_id', '154').eq('courses.curriculum_plan', '3')
          .order('semester').order('position')
          .returns<{ semester: number; display_row: number | null; requirement: unknown; courses: { course_code: string; name: string; credits: number } }[]>(),
      ]);
      if (prerequisites.error || !prerequisites.data.length || prerequisites.data.length !== prerequisites.count ||
          catalog.error || !catalog.data.length || catalog.data.length !== catalog.count) {
        throw new Error('Curriculum unavailable');
      }
      const schedule = program.schedule;
      let mentionCode = schedule?.mention;
      const rut = account.snapshot.student?.rut.replace(/[.\s]/g, '');
      if (schedule && mentionCode !== '1' && mentionCode !== '2' && rut && /^\d{6,9}-[\dK]$/i.test(rut)) {
        const dottedRut = rut.replace(/\B(?=(\d{3})+-)/g, '.');
        const { data } = await client.schema('public').from('portal_accounts')
          .select('programs:snapshot->programs')
          .in('snapshot->student->>rut', [rut.toUpperCase(), rut.toLowerCase(), dottedRut.toUpperCase(), dottedRut.toLowerCase()])
          .maybeSingle<{ programs: AcademicSnapshot['programs'] }>();
        mentionCode = data?.programs?.find(({ code, plan }) => code === '154' && plan === '3')?.schedule?.mention;
      }
      const mention = mentionCode === '1' ? 'information' : mentionCode === '2' ? 'software' : null;
      const period = schedule && (schedule.semester === 1 || schedule.semester === 2)
        ? { year: schedule.academicYear, term: schedule.semester }
        : null;
      const scheduledCourses = schedule ? [...new Map(schedule.classes.map(({ courseCode, courseName }) => [
        courseCode, { code: courseCode, name: courseName },
      ])).values()] : null;
      const grades = program.finalGrades;
      const finalGrades = grades && typeof grades === 'object' && !Array.isArray(grades)
        ? Object.fromEntries(catalog.data.flatMap(({ courses }) => {
          const grade = grades[courses.course_code];
          return typeof grade === 'number' && Number.isFinite(grade) && grade >= 1 && grade <= 7
            ? [[courses.course_code, grade] as const] : [];
        }))
        : undefined;
      return {
        prerequisites: prerequisites.data,
        catalog: catalog.data.map(({ courses, semester, display_row, requirement }) => ({
          code: courses.course_code, name: courses.name, credits: courses.credits,
          semester, row: display_row ?? undefined, requirement,
        })),
        mention,
        period,
        scheduledCourses,
        ...(finalGrades && Object.keys(finalGrades).length ? { finalGrades } : {}),
      };
    },
    async accountByEmail(email: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_accounts').select(fields).eq('email', email).maybeSingle();
      if (error) throw new Error('Storage unavailable');
      return data as Account | null;
    },
    async session(hash: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_sessions').select('account_id')
        .eq('token_hash', hash).gt('expires_at', new Date().toISOString()).maybeSingle();
      if (error) throw new Error('Storage unavailable');
      if (!data?.account_id) return null;
      const { data: account, error: accountError } = await client.from('portal_accounts')
        .select(fields).eq('id', data.account_id).maybeSingle();
      if (accountError) throw new Error('Storage unavailable');
      return account as Account | null;
    },
    async createSession(accountId: string, hash: string, expires: string) {
      const { error } = await client.from('portal_sessions').insert({ account_id: accountId, token_hash: hash, expires_at: expires });
      if (error) throw new Error('Storage unavailable');
    },
    async revoke(hash: string) {
      const { error } = await client.from('portal_sessions').delete().eq('token_hash', hash);
      if (error) throw new Error('Storage unavailable');
    },
    async campusBuildings() {
      const { data, error } = await client
        .from('campus_buildings')
        .select('building_id,campus_name,name,short_code,latitude,longitude,description,sector')
        .like('building_id', 'CJP%')
        .order('building_id', { ascending: true });
      if (error) throw new Error('Storage unavailable');
      return data ?? [];
    },
    async campusRooms() {
      const { data, error } = await client
        .from('campus_rooms')
        .select('room_code,building_id,floor,name,room_type,capacity,has_map')
        .like('building_id', 'CJP%')
        .order('room_code', { ascending: true });
      if (error) throw new Error('Storage unavailable');
      return data ?? [];
    },
  };
}
