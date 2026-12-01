"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/app/session-provider";
import { showAcademicNotificationToast } from "@/components/app/notification-toast";
import { useAppointments } from "@/hooks/use-appointments";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_PREFS_EVENT,
  fetchNotificationStatus,
  findDueInAppReminders,
  hasSeenInAppReminder,
  markInAppReminderSeen,
  readLocalNotificationPreferences,
  type NotificationPreferences,
  type NotificationReminderItem,
} from "@/lib/notifications";

interface SwPushMessage {
  type?: string;
  payload?: Partial<NotificationReminderItem>;
}

export function NotificationMonitor() {
  const session = useSession();
  const { solicitudes } = useAppointments();
  const router = useRouter();
  const prefsRef = useRef<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  const solicitudesRef = useRef(solicitudes);

  useEffect(() => {
    solicitudesRef.current = solicitudes;
  }, [solicitudes]);

  const showToast = useCallback(
    (reminder: NotificationReminderItem) => {
      showAcademicNotificationToast({
        reminder,
        onNavigate: (url) => router.push(url),
      });
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();
    const localPrefs = readLocalNotificationPreferences();
    if (localPrefs) {
      prefsRef.current = localPrefs;
    }

    fetchNotificationStatus(controller.signal)
      .then((status) => {
        if (!controller.signal.aborted) {
          prefsRef.current = status.preferences;
        }
      })
      .catch(() => {
        // Sin conexión o backend apagado: conserva preferencia local si existe.
      });

    const onPrefsChanged = (event: Event) => {
      const custom = event as CustomEvent<NotificationPreferences>;
      if (custom.detail) {
        prefsRef.current = custom.detail;
      }
    };

    const onSwMessage = (event: MessageEvent<SwPushMessage>) => {
      if (event.data?.type !== "UCT_IN_APP_NOTIFICATION") return;
      const payload = event.data.payload;
      if (!payload?.title || !payload?.body) return;

      const key =
        payload.key ??
        `sw:${payload.eventType ?? "event"}:${payload.title}:${payload.body}`;
      if (hasSeenInAppReminder(key)) return;
      markInAppReminderSeen(key);

      showToast({
        key,
        title: payload.title,
        body: payload.body,
        url: payload.url ?? "/horarios",
        eventType: payload.eventType ?? "class",
        subject: payload.subject,
        location: payload.location,
        eventTime: payload.eventTime,
      });
    };

    const evaluate = () => {
      if (document.visibilityState !== "visible") return;
      const due = findDueInAppReminders({
        session,
        appointments: solicitudesRef.current,
        preferences: prefsRef.current,
      });
      for (const item of due) {
        if (hasSeenInAppReminder(item.key)) continue;
        markInAppReminderSeen(item.key);
        showToast(item);
      }
    };

    window.addEventListener(NOTIFICATION_PREFS_EVENT, onPrefsChanged);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onSwMessage);
    }

    evaluate();
    const interval = setInterval(evaluate, 30_000);

    return () => {
      controller.abort();
      clearInterval(interval);
      window.removeEventListener(NOTIFICATION_PREFS_EVENT, onPrefsChanged);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      }
    };
  }, [session, showToast]);

  return null;
}
