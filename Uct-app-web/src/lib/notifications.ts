import type { PortalSession } from "@/features/auth/client";
import {
  currentScheduleDay,
  currentSantiagoMinutes,
  santiagoIsoDate,
  timeToMinutes,
} from "@/features/horarios/schedule";
import type { SolicitudAtencion } from "@/types/atencion";

export const LEAD_MINUTE_OPTIONS = [5, 10, 15, 30, 60] as const;
export type LeadMinutes = (typeof LEAD_MINUTE_OPTIONS)[number];

export interface NotificationPreferences {
  enabled: boolean;
  leadMinutes: LeadMinutes;
  notifyClasses: boolean;
  notifyAppointments: boolean;
}

export interface NotificationStatusResponse {
  vapidConfigured: boolean;
  vapidPublicKey: string | null;
  subscriptionCount: number;
  preferences: NotificationPreferences;
}

export interface NotificationReminderItem {
  key: string;
  title: string;
  body: string;
  url: string;
  eventType: "class" | "appointment" | "test";
  subject?: string;
  location?: string;
  eventTime?: string;
  leadLabel?: string;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  leadMinutes: 15,
  notifyClasses: true,
  notifyAppointments: true,
};

export const NOTIFICATION_PREFS_STORAGE_KEY = "uct.notifications.prefs.v1";
export const NOTIFICATION_PREFS_EVENT = "uct:notification-prefs-changed";
const SEEN_IN_APP_STORAGE_PREFIX = "uct.notifications.seen:";

const INACTIVE_SOLICITUD_STATES = new Set([
  "Declinada por docente",
  "Realizada",
  "Sin respuesta",
  "Cancelada",
]);

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function findDueInAppReminders(input: {
  session: PortalSession;
  appointments: SolicitudAtencion[];
  preferences: NotificationPreferences;
  now?: Date;
}): NotificationReminderItem[] {
  const { session, appointments, preferences, now = new Date() } = input;
  if (!preferences.enabled) return [];

  const reminders: NotificationReminderItem[] = [];
  const todayIso = santiagoIsoDate(now);
  const todayDay = currentScheduleDay(now);
  const nowMin = currentSantiagoMinutes(now);
  const nowMs = now.getTime();

  if (preferences.notifyClasses) {
    const seenClasses = new Set<string>();
    for (const program of session.academics.programs) {
      for (const block of program.schedule?.classes ?? []) {
        if (block.dayOfWeek !== todayDay) continue;
        const startMin = timeToMinutes(block.startTime);
        const diff = startMin - nowMin;
        if (diff < 0 || diff > preferences.leadMinutes) continue;

        const key = `class:${todayIso}:${block.courseCode}:${block.startTime}`;
        if (seenClasses.has(key)) continue;
        seenClasses.add(key);

        const location =
          [block.room, block.building, block.campus]
            .map((part) => part.trim())
            .filter(Boolean)
            .join(" · ") || "Campus UCT";
        const eventTime = `${block.startTime}–${block.endTime}`;
        const leadLabel = diff === 0 ? "Ahora" : `En ${diff} min`;

        reminders.push({
          key,
          title: diff === 0 ? "Clase ahora" : `Clase en ${diff} min`,
          body: `${block.courseName} · ${location} · ${eventTime}`,
          url: "/horarios",
          eventType: "class",
          subject: block.courseName,
          location,
          eventTime,
          leadLabel,
        });
      }
    }
  }

  if (preferences.notifyAppointments) {
    for (const solicitud of appointments) {
      if (INACTIVE_SOLICITUD_STATES.has(solicitud.estado)) continue;
      if (!solicitud.startsAtIso) continue;
      const startsMs = Date.parse(solicitud.startsAtIso);
      if (!Number.isFinite(startsMs)) continue;

      const diffMin = Math.round((startsMs - nowMs) / 60_000);
      if (diffMin < 0 || diffMin > preferences.leadMinutes) continue;

      const location = solicitud.ubicacion?.trim() || solicitud.modalidad;
      const hora = solicitud.horaInicio ? `${solicitud.horaInicio} hrs` : solicitud.horarioTexto;
      const leadLabel = diffMin === 0 ? "Ahora" : `En ${diffMin} min`;
      reminders.push({
        key: `appt:${solicitud.id}`,
        title: diffMin === 0 ? "Reunión ahora" : `Reunión en ${diffMin} min`,
        body: `${solicitud.docenteNombre} · ${location} · ${hora}`,
        url: "/atencion",
        eventType: "appointment",
        subject: solicitud.docenteNombre,
        location,
        eventTime: hora,
        leadLabel,
      });
    }
  }

  return reminders;
}

export function parseReminderDetails(
  item: Pick<
    NotificationReminderItem,
    "title" | "body" | "subject" | "location" | "eventTime" | "leadLabel" | "eventType"
  >,
): {
  subject: string;
  location: string;
  eventTime: string;
  leadLabel: string;
} {
  const parts = item.body
    .split(" · ")
    .map((part) => part.trim())
    .filter(Boolean);
  const subject = item.subject?.trim() || parts[0] || item.title;
  const eventTime =
    item.eventTime?.trim() || (parts.length > 2 ? parts[parts.length - 1] : "Próximo bloque");
  const location =
    item.location?.trim() ||
    (parts.length > 2
      ? parts.slice(1, -1).join(" · ")
      : parts.length === 2
        ? parts[1]
        : "Campus UCT");

  const leadMatch = item.title.match(/(\d+)\s*min/i);
  const leadLabel =
    item.leadLabel?.trim() ||
    (item.eventType === "test"
      ? "Vista previa"
      : /ahora/i.test(item.title)
        ? "Ahora"
        : leadMatch
          ? `En ${leadMatch[1]} min`
          : "Próximo");

  return { subject, location, eventTime, leadLabel };
}

export function hasSeenInAppReminder(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(`${SEEN_IN_APP_STORAGE_PREFIX}${key}`) === "1";
  } catch {
    return false;
  }
}

export function markInAppReminderSeen(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${SEEN_IN_APP_STORAGE_PREFIX}${key}`, "1");
  } catch {
    // Almacenamiento bloqueado en navegación privada estricta.
  }
}

export function saveLocalNotificationPreferences(prefs: NotificationPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(
      new CustomEvent<NotificationPreferences>(NOTIFICATION_PREFS_EVENT, { detail: prefs }),
    );
  } catch {
    // Sin persistencia local.
  }
}

export function readLocalNotificationPreferences(): NotificationPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    if (
      typeof parsed.enabled !== "boolean" ||
      typeof parsed.notifyClasses !== "boolean" ||
      typeof parsed.notifyAppointments !== "boolean" ||
      typeof parsed.leadMinutes !== "number" ||
      !(LEAD_MINUTE_OPTIONS as readonly number[]).includes(parsed.leadMinutes)
    ) {
      return null;
    }
    return parsed as NotificationPreferences;
  } catch {
    return null;
  }
}

export async function fetchNotificationStatus(
  signal?: AbortSignal,
): Promise<NotificationStatusResponse> {
  const response = await fetch("/api/notifications/preferences", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error("No se pudieron cargar las preferencias.");
  }
  const data = (await response.json()) as NotificationStatusResponse;
  saveLocalNotificationPreferences(data.preferences);
  return data;
}

export async function updateNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<NotificationStatusResponse> {
  const response = await fetch("/api/notifications/preferences", {
    method: "PUT",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(preferences),
  });
  if (!response.ok) {
    throw new Error("No se pudieron guardar las preferencias.");
  }
  const data = (await response.json()) as NotificationStatusResponse;
  saveLocalNotificationPreferences(data.preferences);
  return data;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration?.active || !("pushManager" in registration)) return null;
  return registration.pushManager.getSubscription();
}

async function resolveActiveRegistration(): Promise<ServiceWorkerRegistration> {
  if (!("serviceWorker" in navigator)) {
    throw new Error("El navegador no admite Service Worker.");
  }

  let registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration && process.env.NODE_ENV === "production") {
    registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
  }
  if (!registration) {
    throw new Error("El Service Worker aún no está activo en este entorno.");
  }
  if (registration.active) return registration;

  const ready = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 8000)),
  ]);
  if (!ready?.active) {
    throw new Error("El Service Worker no terminó de activarse a tiempo.");
  }
  return ready;
}

export async function subscribeDevicePush(vapidPublicKey: string): Promise<{
  subscriptionCount: number;
  preferences: NotificationPreferences;
}> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Tu navegador no admite notificaciones Push.");
  }

  const registration = await resolveActiveRegistration();

  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    }));

  const serialized = subscription.toJSON();
  const p256dh = serialized.keys?.p256dh;
  const auth = serialized.keys?.auth;
  if (!serialized.endpoint || !p256dh || !auth) {
    throw new Error("No pudimos leer las llaves de suscripción del navegador.");
  }

  const response = await fetch("/api/notifications/subscribe", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint: serialized.endpoint,
      keys: { p256dh, auth },
      userAgent: navigator.userAgent,
    }),
  });
  if (!response.ok) {
    throw new Error("No pudimos registrar este dispositivo.");
  }

  const result = (await response.json()) as {
    subscriptionCount: number;
    preferences: NotificationPreferences;
  };
  saveLocalNotificationPreferences(result.preferences);
  return result;
}

export async function unsubscribeDevicePush(): Promise<number> {
  const subscription = await getActivePushSubscription();
  if (!subscription) return 0;

  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();

  const response = await fetch("/api/notifications/subscribe", {
    method: "DELETE",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint }),
  });
  if (!response.ok) {
    throw new Error("No pudimos desvincular este dispositivo.");
  }
  const result = (await response.json()) as { subscriptionCount: number };
  return result.subscriptionCount;
}

export async function sendTestNotification(): Promise<{
  sent: number;
  failed: number;
  removed: number;
  payload: { title: string; body: string; url: string };
}> {
  const response = await fetch("/api/notifications/test", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("No pudimos enviar la notificación de prueba.");
  }
  return response.json();
}
