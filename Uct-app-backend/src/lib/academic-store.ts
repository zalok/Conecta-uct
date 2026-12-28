import { createClient } from '@supabase/supabase-js';
import type { AcademicSnapshot } from './academic-snapshot';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
  type PushSubscriptionInput,
  type StoredPushSubscription,
} from './notifications';
import type { ParsedValidationFeedback } from './validation-feedback';
import {
  AppointmentConflictError,
  canTransitionStatus,
  resolveClockTransition,
  toAppointmentDto,
  type AppointmentDto,
  type AppointmentEventRow,
  type AppointmentRow,
  type CreateAppointmentInput,
  type DocenteMetaRow,
  type OccupiedSlotDto,
  type ReconcileAppointmentInput,
} from './appointments';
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
      const [prerequisites, catalog, record] = await Promise.all([
        client.schema('public').from('prerrequisitos_malla')
          .select('asig_codigo,asig_codigo_prerrec,men_codigo', { count: 'exact' })
          .eq('carr_codigo', 154).eq('plan_codigo', 3).eq('prea_vigente', 'S'),
        client.from('malla_plan_courses')
          .select('semester,position,display_row,requirement,courses!inner(course_code,name,credits)', { count: 'exact' })
          .eq('courses.program_id', '154').eq('courses.curriculum_plan', '3')
          .order('semester').order('position')
          .returns<{ semester: number; display_row: number | null; requirement: unknown; courses: { course_code: string; name: string; credits: number } }[]>(),
        client.from('malla_account_records').select('final_grades,in_progress_codes')
          .eq('account_id', account.id)
          .maybeSingle<{ final_grades: Record<string, number>; in_progress_codes: string[] }>(),
      ]);
      if (prerequisites.error || !prerequisites.data.length || prerequisites.data.length !== prerequisites.count ||
          catalog.error || !catalog.data.length || catalog.data.length !== catalog.count ||
          (record.error && record.error.code !== 'PGRST205')) {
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
      const mallaRecord = record.data;
      const scheduledCourses = mallaRecord
        ? catalog.data.flatMap(({ courses }) => mallaRecord.in_progress_codes.includes(courses.course_code)
          ? [{ code: courses.course_code, name: courses.name }] : [])
        : schedule ? [...new Map(schedule.classes.map(({ courseCode, courseName }) => [
          courseCode, { code: courseCode, name: courseName },
        ])).values()] : null;
      const grades = mallaRecord?.final_grades ?? program.finalGrades;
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
        ...(finalGrades === undefined ? {} : { finalGrades }),
      };
    },
    async authenticate(email: string, password: string): Promise<Account | null> {
      const { data, error } = await client.rpc('portal_login', { p_email: email, p_password: password }).select(fields).maybeSingle();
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
    async listAppointments(
      studentNumber: string,
      nowIso = new Date().toISOString()
    ): Promise<{ appointments: AppointmentDto[]; occupiedSlots: OccupiedSlotDto[] }> {
      const { data: rawRows, error: rowsError } = await client
        .from('teacher_appointments')
        .select('*')
        .eq('student_number', studentNumber)
        .order('starts_at', { ascending: false })
        .returns<AppointmentRow[]>();
      if (rowsError) throw new Error('Storage unavailable');

      const rows = rawRows ?? [];
      const nowMs = Date.parse(nowIso);

      const settledRows = await Promise.all(
        rows.map(async (row) => {
          const clockNext = resolveClockTransition(row, nowMs);
          if (!clockNext) return row;

          const { data: updated, error: updateError } = await client
            .from('teacher_appointments')
            .update({
              status: clockNext.toStatus,
              completed_at: clockNext.completedAt ?? row.completed_at,
              updated_at: nowIso,
            })
            .eq('id', row.id)
            .eq('student_number', studentNumber)
            .eq('status', row.status)
            .select('*')
            .maybeSingle<AppointmentRow>();
          if (updateError) throw new Error('Storage unavailable');

          if (!updated) {
            const { data: fresh, error: freshError } = await client
              .from('teacher_appointments')
              .select('*')
              .eq('id', row.id)
              .eq('student_number', studentNumber)
              .maybeSingle<AppointmentRow>();
            if (freshError) throw new Error('Storage unavailable');
            return fresh ?? row;
          }

          const { error: eventError } = await client
            .from('teacher_appointment_events')
            .insert({
              appointment_id: row.id,
              from_status: row.status,
              to_status: clockNext.toStatus,
              actor_type: 'system',
              source: 'clock',
              note: clockNext.note,
              metadata: { endsAt: row.ends_at },
            });
          if (eventError) throw new Error('Storage unavailable');

          return updated;
        })
      );

      const ids = settledRows.map((row) => row.id);
      const [eventsResult, docentesResult, occupiedResult] = await Promise.all([
        ids.length > 0
          ? client
              .from('teacher_appointment_events')
              .select('*')
              .in('appointment_id', ids)
              .order('occurred_at', { ascending: true })
              .order('id', { ascending: true })
              .returns<AppointmentEventRow[]>()
          : Promise.resolve({ data: [] as AppointmentEventRow[], error: null }),
        client
          .schema('public')
          .from('docentes')
          .select('id,nombre,cargo,unidad_academica,email,ubicacion,building_id,google_calendar_url')
          .returns<DocenteMetaRow[]>(),
        client
          .from('teacher_appointments')
          .select('docente_id,slot_key,starts_at')
          .in('status', ['pending', 'confirmed', 'rescheduled'])
          .gte('ends_at', nowIso)
          .returns<{ docente_id: string; slot_key: string; starts_at: string }[]>(),
      ]);

      if (eventsResult.error || docentesResult.error || occupiedResult.error) {
        throw new Error('Storage unavailable');
      }

      const eventsByAppt = new Map<string, AppointmentEventRow[]>();
      for (const ev of eventsResult.data ?? []) {
        const list = eventsByAppt.get(ev.appointment_id);
        if (list) list.push(ev);
        else eventsByAppt.set(ev.appointment_id, [ev]);
      }

      const docentesById = new Map<string, DocenteMetaRow>();
      for (const doc of docentesResult.data ?? []) {
        docentesById.set(doc.id, doc);
      }

      const appointments = settledRows.map((row) =>
        toAppointmentDto(row, eventsByAppt.get(row.id) ?? [], docentesById)
      );
      const occupiedSlots: OccupiedSlotDto[] = (occupiedResult.data ?? []).map((slot) => ({
        docenteId: slot.docente_id,
        slotKey: slot.slot_key,
        startsAt: slot.starts_at,
      }));

      return { appointments, occupiedSlots };
    },
    async createAppointment(
      studentNumber: string,
      input: CreateAppointmentInput
    ): Promise<AppointmentDto | null> {
      const { data: docenteRow, error: docenteError } = await client
        .schema('public')
        .from('docentes')
        .select('id,nombre,cargo,unidad_academica,email,ubicacion,building_id,google_calendar_url')
        .eq('id', input.docenteId)
        .eq('atencion_activa', true)
        .maybeSingle<DocenteMetaRow>();
      if (docenteError) throw new Error('Storage unavailable');
      if (!docenteRow) return null;

      const { data: inserted, error: insertError } = await client
        .from('teacher_appointments')
        .insert({
          student_number: studentNumber,
          docente_id: input.docenteId,
          slot_key: input.slotKey,
          starts_at: input.startsAt,
          ends_at: input.endsAt,
          modality: input.modality,
          location: input.location,
          building_id: input.buildingId,
          reason: input.reason,
          status: 'pending',
          google_event_id: input.googleEventId,
          google_synced: false,
          google_calendar_sync_url: input.googleCalendarSyncUrl,
        })
        .select('*')
        .single<AppointmentRow>();

      if (insertError) {
        if (insertError.code === '23505') {
          throw new AppointmentConflictError();
        }
        throw new Error('Storage unavailable');
      }

      const { data: eventRow, error: eventError } = await client
        .from('teacher_appointment_events')
        .insert({
          appointment_id: inserted.id,
          from_status: null,
          to_status: 'pending',
          actor_type: 'student',
          source: 'student_ui',
          note: 'Solicitud registrada',
          metadata: { modality: input.modality, slotKey: input.slotKey },
        })
        .select('*')
        .single<AppointmentEventRow>();
      if (eventError) throw new Error('Storage unavailable');

      const docentesById = new Map<string, DocenteMetaRow>([[docenteRow.id, docenteRow]]);
      return toAppointmentDto(inserted, [eventRow], docentesById);
    },
    async reconcileAppointment(
      studentNumber: string,
      appointmentId: string,
      input: ReconcileAppointmentInput,
      nowIso = new Date().toISOString()
    ): Promise<AppointmentDto | null> {
      const { data: row, error: fetchError } = await client
        .from('teacher_appointments')
        .select('*')
        .eq('id', appointmentId)
        .eq('student_number', studentNumber)
        .maybeSingle<AppointmentRow>();
      if (fetchError) throw new Error('Storage unavailable');
      if (!row) return null;

      const loadHydrated = async (target: AppointmentRow) => {
        const [eventsRes, docRes] = await Promise.all([
          client
            .from('teacher_appointment_events')
            .select('*')
            .eq('appointment_id', target.id)
            .order('occurred_at', { ascending: true })
            .order('id', { ascending: true })
            .returns<AppointmentEventRow[]>(),
          client
            .schema('public')
            .from('docentes')
            .select('id,nombre,cargo,unidad_academica,email,ubicacion,building_id,google_calendar_url')
            .eq('id', target.docente_id)
            .maybeSingle<DocenteMetaRow>(),
        ]);
        if (eventsRes.error || docRes.error) throw new Error('Storage unavailable');
        const docentesById = new Map<string, DocenteMetaRow>();
        if (docRes.data) docentesById.set(docRes.data.id, docRes.data);
        return toAppointmentDto(target, eventsRes.data ?? [], docentesById);
      };

      const statusChanged = input.toStatus !== row.status;
      if (statusChanged && !canTransitionStatus(row.status, input.toStatus)) {
        return loadHydrated(row);
      }

      if (!statusChanged && input.googleSynced === row.google_synced) {
        return loadHydrated(row);
      }

      const patch: Record<string, unknown> = {
        status: input.toStatus,
        google_synced: input.googleSynced,
        updated_at: nowIso,
      };
      if (input.source === 'google_rsvp' || input.source === 'google_slots') {
        patch.last_synced_at = nowIso;
      }
      if (input.toStatus === 'confirmed' && !row.confirmed_at) {
        patch.confirmed_at = nowIso;
      }
      if (input.toStatus === 'completed' && !row.completed_at) {
        patch.completed_at = row.ends_at;
      }

      const { data: updated, error: updateError } = await client
        .from('teacher_appointments')
        .update(patch)
        .eq('id', row.id)
        .eq('student_number', studentNumber)
        .select('*')
        .single<AppointmentRow>();
      if (updateError) throw new Error('Storage unavailable');

      if (statusChanged) {
        const actorType = input.source === 'clock' ? 'system' : 'teacher';
        const defaultNotes: Record<string, string> = {
          confirmed: 'Cita confirmada por el docente',
          declined: 'Cita declinada o liberada por el docente',
          rescheduled: 'Cita reprogramada por el docente',
          completed: 'Bloque horario concluido',
          expired: 'Bloque vencido sin respuesta docente',
          pending: 'Cita pendiente de confirmación docente',
        };
        const { error: eventError } = await client
          .from('teacher_appointment_events')
          .insert({
            appointment_id: row.id,
            from_status: row.status,
            to_status: input.toStatus,
            actor_type: actorType,
            source: input.source,
            note: input.note ?? defaultNotes[input.toStatus] ?? null,
            metadata: input.metadata,
          });
        if (eventError) throw new Error('Storage unavailable');
      }

      return loadHydrated(updated);
    },
    async cancelAppointment(
      studentNumber: string,
      appointmentId: string,
      nowIso = new Date().toISOString()
    ): Promise<AppointmentDto | null> {
      const { data: row, error: fetchError } = await client
        .from('teacher_appointments')
        .select('*')
        .eq('id', appointmentId)
        .eq('student_number', studentNumber)
        .maybeSingle<AppointmentRow>();
      if (fetchError) throw new Error('Storage unavailable');
      if (!row) return null;

      let targetRow = row;
      if (
        row.status !== 'cancelled' &&
        row.status !== 'completed' &&
        row.status !== 'declined' &&
        row.status !== 'expired'
      ) {
        const { data: updated, error: updateError } = await client
          .from('teacher_appointments')
          .update({
            status: 'cancelled',
            google_synced: false,
            cancelled_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', row.id)
          .eq('student_number', studentNumber)
          .select('*')
          .single<AppointmentRow>();
        if (updateError) throw new Error('Storage unavailable');
        targetRow = updated;

        const { error: eventError } = await client
          .from('teacher_appointment_events')
          .insert({
            appointment_id: row.id,
            from_status: row.status,
            to_status: 'cancelled',
            actor_type: 'student',
            source: 'student_ui',
            note: 'Cancelada por el estudiante',
            metadata: {},
          });
        if (eventError) throw new Error('Storage unavailable');
      }

      const [eventsRes, docRes] = await Promise.all([
        client
          .from('teacher_appointment_events')
          .select('*')
          .eq('appointment_id', targetRow.id)
          .order('occurred_at', { ascending: true })
          .order('id', { ascending: true })
          .returns<AppointmentEventRow[]>(),
        client
          .schema('public')
          .from('docentes')
          .select('id,nombre,cargo,unidad_academica,email,ubicacion,building_id,google_calendar_url')
          .eq('id', targetRow.docente_id)
          .maybeSingle<DocenteMetaRow>(),
      ]);
      if (eventsRes.error || docRes.error) throw new Error('Storage unavailable');
      const docentesById = new Map<string, DocenteMetaRow>();
      if (docRes.data) docentesById.set(docRes.data.id, docRes.data);
      return toAppointmentDto(targetRow, eventsRes.data ?? [], docentesById);
    },
    async ownsGoogleEvent(
      studentNumber: string,
      googleEventId: string
    ): Promise<boolean> {
      const { data, error } = await client
        .from('teacher_appointments')
        .select('id')
        .eq('student_number', studentNumber)
        .eq('google_event_id', googleEventId)
        .limit(1)
        .maybeSingle<{ id: string }>();
      if (error) throw new Error('Storage unavailable');
      return Boolean(data?.id);
    },
    async getNotificationPreferences(accountId: string): Promise<NotificationPreferences> {
      const { data, error } = await client
        .from('notification_preferences')
        .select('enabled,lead_minutes,notify_classes,notify_appointments')
        .eq('account_id', accountId)
        .maybeSingle<{
          enabled: boolean;
          lead_minutes: number;
          notify_classes: boolean;
          notify_appointments: boolean;
        }>();
      if (error) throw new Error('Storage unavailable');
      if (!data) return DEFAULT_NOTIFICATION_PREFERENCES;
      const leadMinutes = ([5, 10, 15, 30, 60] as const).includes(
        data.lead_minutes as NotificationPreferences['leadMinutes'],
      )
        ? (data.lead_minutes as NotificationPreferences['leadMinutes'])
        : 15;
      return {
        enabled: data.enabled,
        leadMinutes,
        notifyClasses: data.notify_classes,
        notifyAppointments: data.notify_appointments,
      };
    },
    async upsertNotificationPreferences(
      accountId: string,
      prefs: NotificationPreferences,
    ): Promise<NotificationPreferences> {
      const { data, error } = await client
        .from('notification_preferences')
        .upsert(
          {
            account_id: accountId,
            enabled: prefs.enabled,
            lead_minutes: prefs.leadMinutes,
            notify_classes: prefs.notifyClasses,
            notify_appointments: prefs.notifyAppointments,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'account_id' },
        )
        .select('enabled,lead_minutes,notify_classes,notify_appointments')
        .single<{
          enabled: boolean;
          lead_minutes: NotificationPreferences['leadMinutes'];
          notify_classes: boolean;
          notify_appointments: boolean;
        }>();
      if (error || !data) throw new Error('Storage unavailable');
      return {
        enabled: data.enabled,
        leadMinutes: data.lead_minutes,
        notifyClasses: data.notify_classes,
        notifyAppointments: data.notify_appointments,
      };
    },
    async listPushSubscriptions(accountId: string): Promise<StoredPushSubscription[]> {
      const { data, error } = await client
        .from('push_subscriptions')
        .select('id,account_id,endpoint,p256dh,auth')
        .eq('account_id', accountId)
        .returns<StoredPushSubscription[]>();
      if (error) throw new Error('Storage unavailable');
      return data ?? [];
    },
    async upsertPushSubscription(accountId: string, input: PushSubscriptionInput): Promise<void> {
      const { error } = await client.from('push_subscriptions').upsert(
        {
          account_id: accountId,
          endpoint: input.endpoint,
          p256dh: input.keys.p256dh,
          auth: input.keys.auth,
          user_agent: input.userAgent ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' },
      );
      if (error) throw new Error('Storage unavailable');

      const { data: existingPrefs, error: prefsReadError } = await client
        .from('notification_preferences')
        .select('account_id')
        .eq('account_id', accountId)
        .maybeSingle<{ account_id: string }>();
      if (prefsReadError) throw new Error('Storage unavailable');

      if (!existingPrefs) {
        const { error: prefsWriteError } = await client
          .from('notification_preferences')
          .insert({
            account_id: accountId,
            enabled: true,
            lead_minutes: DEFAULT_NOTIFICATION_PREFERENCES.leadMinutes,
            notify_classes: DEFAULT_NOTIFICATION_PREFERENCES.notifyClasses,
            notify_appointments: DEFAULT_NOTIFICATION_PREFERENCES.notifyAppointments,
          });
        if (prefsWriteError) throw new Error('Storage unavailable');
      }
    },
    async deletePushSubscription(accountId: string, endpoint: string): Promise<void> {
      const { error } = await client
        .from('push_subscriptions')
        .delete()
        .eq('account_id', accountId)
        .eq('endpoint', endpoint);
      if (error) throw new Error('Storage unavailable');
    },
    async deletePushSubscriptionsByEndpoints(endpoints: string[]): Promise<void> {
      if (endpoints.length === 0) return;
      const { error } = await client
        .from('push_subscriptions')
        .delete()
        .in('endpoint', endpoints);
      if (error) throw new Error('Storage unavailable');
    },
    async claimNotificationDelivery(
      accountId: string,
      eventKey: string,
      channel: 'push' | 'test',
    ): Promise<boolean> {
      const { error } = await client.from('notification_deliveries').insert({
        account_id: accountId,
        event_key: eventKey,
        channel,
      });
      if (!error) return true;
      if ((error as { code?: string }).code === '23505') return false;
      throw new Error('Storage unavailable');
    },
    async listDispatchTargets(nowIso = new Date().toISOString()) {
      const [prefsRes, subsRes, accountsRes, apptsRes, docentesRes] = await Promise.all([
        client
          .from('notification_preferences')
          .select('account_id,enabled,lead_minutes,notify_classes,notify_appointments')
          .eq('enabled', true)
          .returns<
            {
              account_id: string;
              enabled: boolean;
              lead_minutes: NotificationPreferences['leadMinutes'];
              notify_classes: boolean;
              notify_appointments: boolean;
            }[]
          >(),
        client
          .from('push_subscriptions')
          .select('id,account_id,endpoint,p256dh,auth')
          .returns<StoredPushSubscription[]>(),
        client
          .from('portal_accounts')
          .select('id,snapshot')
          .returns<{ id: string; snapshot: AcademicSnapshot }[]>(),
        client
          .from('teacher_appointments')
          .select('*')
          .in('status', ['pending', 'confirmed', 'rescheduled'])
          .gte('starts_at', nowIso)
          .returns<AppointmentRow[]>(),
        client
          .schema('public')
          .from('docentes')
          .select('id,nombre,ubicacion')
          .returns<Pick<DocenteMetaRow, 'id' | 'nombre' | 'ubicacion'>[]>(),
      ]);

      if (
        prefsRes.error ||
        subsRes.error ||
        accountsRes.error ||
        apptsRes.error ||
        docentesRes.error
      ) {
        throw new Error('Storage unavailable');
      }

      const subsByAccount = new Map<string, StoredPushSubscription[]>();
      for (const sub of subsRes.data ?? []) {
        const list = subsByAccount.get(sub.account_id) ?? [];
        list.push(sub);
        subsByAccount.set(sub.account_id, list);
      }

      const snapshotByAccount = new Map<string, AcademicSnapshot>();
      for (const acc of accountsRes.data ?? []) {
        snapshotByAccount.set(acc.id, acc.snapshot);
      }

      const apptsByAccount = new Map<string, AppointmentRow[]>();
      for (const appt of apptsRes.data ?? []) {
        const list = apptsByAccount.get(appt.student_number) ?? [];
        list.push(appt);
        apptsByAccount.set(appt.student_number, list);
      }

      const docentesById = new Map<
        string,
        Pick<DocenteMetaRow, 'id' | 'nombre' | 'ubicacion'>
      >();
      for (const doc of docentesRes.data ?? []) {
        docentesById.set(doc.id, doc);
      }

      const accounts = (prefsRes.data ?? []).map((pref) => ({
        accountId: pref.account_id,
        preferences: {
          enabled: pref.enabled,
          leadMinutes: pref.lead_minutes,
          notifyClasses: pref.notify_classes,
          notifyAppointments: pref.notify_appointments,
        } satisfies NotificationPreferences,
        subscriptions: subsByAccount.get(pref.account_id) ?? [],
        snapshot: snapshotByAccount.get(pref.account_id) ?? null,
        appointments: apptsByAccount.get(pref.account_id) ?? [],
      }));

      return { accounts, docentesById };
    },
    async getValidationFeedbackStats(participantHash: string): Promise<{
      submittedCount: number;
      lastSubmittedAt: string | null;
    }> {
      const { data, count, error } = await client
        .from('validation_feedback')
        .select('created_at', { count: 'exact' })
        .eq('participant_hash', participantHash)
        .order('created_at', { ascending: false })
        .limit(1)
        .returns<{ created_at: string }[]>();
      if (error) throw new Error('Storage unavailable');
      return {
        submittedCount: count ?? 0,
        lastSubmittedAt: data?.[0]?.created_at ?? null,
      };
    },
    async createValidationFeedback(
      participantHash: string,
      input: ParsedValidationFeedback
    ): Promise<{ id: string; createdAt: string }> {
      const { data, error } = await client
        .from('validation_feedback')
        .insert({
          form_version: input.formVersion,
          participant_hash: participantHash,
          consent_accepted: input.consentAccepted,
          participant_first_name: input.participantFirstName,
          participant_last_name: input.participantLastName,
          participant_rut: input.participantRut,
          participant_career: input.participantCareer,
          participant_role: input.participantRole,
          mobile_portal_frequency: input.mobilePortalFrequency,
          device_label: input.deviceLabel,
          task_evaluations: input.tasks,
          tasks_attempted_count: input.scores.tasks.tasksAttemptedCount,
          tasks_completed_count: input.scores.tasks.tasksCompletedCount,
          task_completion_rate: input.scores.tasks.taskCompletionRate,
          seq_mean: input.scores.tasks.seqMean,
          sus_1: input.susItems[0],
          sus_2: input.susItems[1],
          sus_3: input.susItems[2],
          sus_4: input.susItems[3],
          sus_5: input.susItems[4],
          sus_6: input.susItems[5],
          sus_7: input.susItems[6],
          sus_8: input.susItems[7],
          sus_9: input.susItems[8],
          sus_10: input.susItems[9],
          sus_score: input.scores.sus.score,
          sus_usability: input.scores.sus.usability,
          sus_learnability: input.scores.sus.learnability,
          sus_grade: input.scores.sus.grade,
          ueq_1: input.ueqItems[0],
          ueq_2: input.ueqItems[1],
          ueq_3: input.ueqItems[2],
          ueq_4: input.ueqItems[3],
          ueq_5: input.ueqItems[4],
          ueq_6: input.ueqItems[5],
          ueq_7: input.ueqItems[6],
          ueq_8: input.ueqItems[7],
          ueq_pragmatic: input.scores.ueq.pragmatic,
          ueq_hedonic: input.scores.ueq.hedonic,
          ueq_overall: input.scores.ueq.overall,
          tam_bi_1: input.tamBiItems[0],
          tam_bi_2: input.tamBiItems[1],
          tam_bi_mean: input.scores.tamBiMean,
          worked_well: input.workedWell,
          issues_found: input.issuesFound,
          suggestions: input.suggestions,
          device_info: input.deviceInfo,
          form_duration_seconds: input.formDurationSeconds,
        })
        .select('id,created_at')
        .single<{ id: string; created_at: string }>();
      if (error || !data) throw new Error('Storage unavailable');
      return { id: data.id, createdAt: data.created_at };
    },
  };
}
