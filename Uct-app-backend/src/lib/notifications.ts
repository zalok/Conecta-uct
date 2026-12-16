import crypto from 'node:crypto';
import { sendNotification, setVapidDetails } from 'web-push';
import { academicStore, backendConfig, type BackendConfig } from './academic-store';
import type { AppointmentRow, DocenteMetaRow } from './appointments';
import type { AcademicSnapshot } from './academic-snapshot';

export const VALID_LEAD_MINUTES = [5, 10, 15, 30, 60] as const;
export type LeadMinutes = (typeof VALID_LEAD_MINUTES)[number];

export interface NotificationPreferences {
  enabled: boolean;
  leadMinutes: LeadMinutes;
  notifyClasses: boolean;
  notifyAppointments: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  leadMinutes: 15,
  notifyClasses: true,
  notifyAppointments: true,
};

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
}

export interface StoredPushSubscription {
  id: string;
  account_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
  eventType: 'class' | 'appointment' | 'test';
  subject: string;
  location: string;
  eventTime: string;
}

export interface DueNotificationEvent {
  eventKey: string;
  payload: PushNotificationPayload;
}

const ACTIVE_APPOINTMENT_STATUSES = new Set(['pending', 'confirmed', 'rescheduled']);
const BASE64URL_REGEX = /^[A-Za-z0-9_-]+={0,2}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function isValidLeadMinutes(value: unknown): value is LeadMinutes {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    (VALID_LEAD_MINUTES as readonly number[]).includes(value)
  );
}

export function vapidConfig(
  env: Record<string, string | undefined> = process.env,
): VapidConfig | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim() ?? '';
  const privateKey = env.VAPID_PRIVATE_KEY?.trim() ?? '';
  const subject = env.VAPID_SUBJECT?.trim() ?? 'mailto:conecta@uct.cl';

  if (!publicKey || !privateKey) return null;
  if (!subject.startsWith('mailto:') && !subject.startsWith('https://')) return null;

  return { publicKey, privateKey, subject };
}

export function cronSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const value = env.NOTIFICATIONS_CRON_SECRET?.trim() ?? '';
  return value.length >= 16 ? value : null;
}

export function isAuthorizedCronRequest(request: Request, expectedSecret: string | null): boolean {
  if (!expectedSecret) return false;
  const authHeader = request.headers.get('authorization') ?? '';
  const prefix = 'Bearer ';
  if (!authHeader.startsWith(prefix)) return false;

  const provided = Buffer.from(authHeader.slice(prefix.length).trim(), 'utf8');
  const expected = Buffer.from(expectedSecret, 'utf8');
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

export function parseNotificationPreferencesInput(raw: unknown): NotificationPreferences {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid preferences payload');
  }
  const { enabled, leadMinutes, notifyClasses, notifyAppointments } = raw;
  if (
    typeof enabled !== 'boolean' ||
    !isValidLeadMinutes(leadMinutes) ||
    typeof notifyClasses !== 'boolean' ||
    typeof notifyAppointments !== 'boolean'
  ) {
    throw new TypeError('Invalid preferences fields');
  }

  return {
    enabled,
    leadMinutes,
    notifyClasses,
    notifyAppointments,
  };
}

function validatePushEndpoint(value: unknown): string {
  if (typeof value !== 'string') throw new TypeError('Invalid endpoint');
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) throw new TypeError('Invalid endpoint length');

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new TypeError('Malformed endpoint URL');
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    throw new TypeError('Unsupported endpoint protocol');
  }
  return parsed.toString();
}

export function parsePushSubscriptionInput(raw: unknown): PushSubscriptionInput {
  if (!isPlainObject(raw) || !isPlainObject(raw.keys)) {
    throw new TypeError('Invalid subscription payload');
  }
  const endpoint = validatePushEndpoint(raw.endpoint);
  const p256dh = typeof raw.keys.p256dh === 'string' ? raw.keys.p256dh.trim() : '';
  const auth = typeof raw.keys.auth === 'string' ? raw.keys.auth.trim() : '';

  if (
    !p256dh ||
    p256dh.length > 512 ||
    !BASE64URL_REGEX.test(p256dh) ||
    !auth ||
    auth.length > 512 ||
    !BASE64URL_REGEX.test(auth)
  ) {
    throw new TypeError('Invalid subscription keys');
  }

  const userAgent =
    typeof raw.userAgent === 'string' && raw.userAgent.trim()
      ? raw.userAgent.trim().slice(0, 300)
      : undefined;

  return {
    endpoint,
    keys: { p256dh, auth },
    ...(userAgent ? { userAgent } : {}),
  };
}

export function parseUnsubscribeInput(raw: unknown): string {
  if (!isPlainObject(raw)) {
    throw new TypeError('Invalid unsubscribe payload');
  }
  return validatePushEndpoint(raw.endpoint);
}

export function getSantiagoClock(now = new Date()) {
  const isoDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Santiago',
    weekday: 'short',
  }).format(now);
  const dayOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday) + 1;

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  return { isoDate, dayOfWeek, nowMinutes: hour * 60 + minute };
}

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : -1;
}

function formatBlockLocation(parts: Array<string | null | undefined>): string {
  const cleaned = parts.map((p) => (p ?? '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(' · ') : 'Campus UCT';
}

function formatSantiagoTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Horario por confirmar';
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const p of new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)) {
    parts[p.type] = p.value;
  }
  const hour = parts.hour === '24' ? '00' : (parts.hour ?? '00');
  return `${hour}:${parts.minute ?? '00'} hrs`;
}

export function findDueNotificationEvents(input: {
  snapshot: AcademicSnapshot | null | undefined;
  appointments: AppointmentRow[];
  docentesById: Map<string, Pick<DocenteMetaRow, 'id' | 'nombre' | 'ubicacion'>>;
  preferences: NotificationPreferences;
  now?: Date;
}): DueNotificationEvent[] {
  const { snapshot, appointments, docentesById, preferences, now = new Date() } = input;
  if (!preferences.enabled) return [];

  const events: DueNotificationEvent[] = [];
  const clock = getSantiagoClock(now);
  const nowMs = now.getTime();

  if (preferences.notifyClasses && snapshot?.programs) {
    const seenClassKeys = new Set<string>();
    for (const program of snapshot.programs) {
      for (const block of program.schedule?.classes ?? []) {
        if (block.dayOfWeek !== clock.dayOfWeek) continue;
        const startMin = hhmmToMinutes(block.startTime);
        const diff = startMin - clock.nowMinutes;
        if (diff < 0 || diff > preferences.leadMinutes) continue;

        const eventKey = `class:${clock.isoDate}:${block.courseCode}:${block.startTime}`;
        if (seenClassKeys.has(eventKey)) continue;
        seenClassKeys.add(eventKey);

        const location = formatBlockLocation([block.room, block.building, block.campus]);
        const eventTime = `${block.startTime}–${block.endTime}`;
        events.push({
          eventKey,
          payload: {
            title: diff === 0 ? 'Clase ahora' : `Clase en ${diff} min`,
            body: `${block.courseName} · ${location} · ${eventTime}`,
            url: '/horarios',
            tag: eventKey,
            eventType: 'class',
            subject: block.courseName,
            location,
            eventTime,
          },
        });
      }
    }
  }

  if (preferences.notifyAppointments) {
    for (const appt of appointments) {
      if (!ACTIVE_APPOINTMENT_STATUSES.has(appt.status)) continue;
      const startsMs = Date.parse(appt.starts_at);
      if (!Number.isFinite(startsMs)) continue;

      const diffMin = Math.round((startsMs - nowMs) / 60_000);
      if (diffMin < 0 || diffMin > preferences.leadMinutes) continue;

      const eventKey = `appt:${appt.id}`;
      const docenteName = docentesById.get(appt.docente_id)?.nombre ?? 'Docente UCT';
      const location = appt.location?.trim() || appt.modality;
      const eventTime = formatSantiagoTime(appt.starts_at);

      events.push({
        eventKey,
        payload: {
          title: diffMin === 0 ? 'Reunión ahora' : `Reunión en ${diffMin} min`,
          body: `${docenteName} · ${location} · ${eventTime}`,
          url: '/atencion',
          tag: eventKey,
          eventType: 'appointment',
          subject: docenteName,
          location,
          eventTime,
        },
      });
    }
  }

  return events;
}

export function buildTestNotificationPayload(
  snapshot: AcademicSnapshot | null | undefined,
  now = new Date(),
): PushNotificationPayload {
  const clock = getSantiagoClock(now);
  const allClasses = snapshot?.programs.flatMap((program) => program.schedule?.classes ?? []) ?? [];
  const nextToday = allClasses
    .filter((block) => block.dayOfWeek === clock.dayOfWeek && hhmmToMinutes(block.startTime) >= clock.nowMinutes)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  const sample = nextToday ?? allClasses[0];

  if (sample) {
    const location = formatBlockLocation([sample.room, sample.building, sample.campus]);
    const eventTime = `${sample.startTime}–${sample.endTime}`;
    return {
      title: 'Prueba · Próxima clase',
      body: `${sample.courseName} · ${location} · ${eventTime}`,
      url: '/horarios',
      tag: `test-${now.getTime()}`,
      eventType: 'test',
      subject: sample.courseName,
      location,
      eventTime,
    };
  }

  return {
    title: 'Prueba · Recordatorio Conecta UCT',
    body: 'Programación I · CT-201 · Campus San Juan Pablo II · 08:30–10:00',
    url: '/horarios',
    tag: `test-${now.getTime()}`,
    eventType: 'test',
    subject: 'Programación I',
    location: 'CT-201 · Campus San Juan Pablo II',
    eventTime: '08:30–10:00',
  };
}

export async function sendWebPushToSubscriptions(
  vapid: VapidConfig,
  subscriptions: StoredPushSubscription[],
  payload: PushNotificationPayload,
): Promise<{ sent: number; failed: number; goneEndpoints: string[] }> {
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0, goneEndpoints: [] };
  }

  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const serialized = JSON.stringify(payload);
  const goneEndpoints: string[] = [];
  let sent = 0;
  let failed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          serialized,
          { TTL: 900, urgency: 'high' },
        );
        sent += 1;
      } catch (error) {
        failed += 1;
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          goneEndpoints.push(sub.endpoint);
        }
      }
    }),
  );

  return { sent, failed, goneEndpoints };
}

export async function dispatchDueNotifications(
  config: BackendConfig | null = backendConfig(),
  env: Record<string, string | undefined> = process.env,
  now = new Date(),
): Promise<{ checkedAccounts: number; sent: number; failed: number; removed: number }> {
  const vapid = vapidConfig(env);
  if (!config || !vapid) {
    return { checkedAccounts: 0, sent: 0, failed: 0, removed: 0 };
  }

  const store = academicStore(config);
  const targets = await store.listDispatchTargets(now.toISOString());
  const allGoneEndpoints = new Set<string>();
  let totalSent = 0;
  let totalFailed = 0;

  for (const target of targets.accounts) {
    if (target.subscriptions.length === 0) continue;

    const events = findDueNotificationEvents({
      snapshot: target.snapshot,
      appointments: target.appointments,
      docentesById: targets.docentesById,
      preferences: target.preferences,
      now,
    });

    for (const event of events) {
      const claimed = await store.claimNotificationDelivery(
        target.accountId,
        event.eventKey,
        'push',
      );
      if (!claimed) continue;

      const result = await sendWebPushToSubscriptions(
        vapid,
        target.subscriptions,
        event.payload,
      );
      totalSent += result.sent;
      totalFailed += result.failed;
      for (const endpoint of result.goneEndpoints) {
        allGoneEndpoints.add(endpoint);
      }
    }
  }

  if (allGoneEndpoints.size > 0) {
    await store.deletePushSubscriptionsByEndpoints([...allGoneEndpoints]);
  }

  return {
    checkedAccounts: targets.accounts.length,
    sent: totalSent,
    failed: totalFailed,
    removed: allGoneEndpoints.size,
  };
}
