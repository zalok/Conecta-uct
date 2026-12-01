"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MdNotificationsActive, MdNotificationsOff, MdSend } from "react-icons/md";
import { showAcademicNotificationToast } from "@/components/app/notification-toast";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  LEAD_MINUTE_OPTIONS,
  fetchNotificationStatus,
  getActivePushSubscription,
  readLocalNotificationPreferences,
  sendTestNotification,
  subscribeDevicePush,
  unsubscribeDevicePush,
  updateNotificationPreferences,
  type LeadMinutes,
  type NotificationPreferences,
  type NotificationReminderItem,
} from "@/lib/notifications";
import { usePwaInstall } from "@/lib/pwa";
import { cn } from "@/lib/utils";
import { SettingsSwitch } from "./settings-switch";

const emptySubscribe = () => () => {};

type PermissionStateLabel = NotificationPermission | "unsupported";

function getPermissionState(): PermissionStateLabel {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function NotificationSettings() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const session = useSession();
  const router = useRouter();
  const { mode } = usePwaInstall();

  const [prefs, setPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [vapidConfigured, setVapidConfigured] = useState(true);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [permission, setPermission] = useState<PermissionStateLabel>("default");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchNotificationStatus(controller.signal).catch(() => null),
      getActivePushSubscription().catch(() => null),
    ]).then(([status, activeSub]) => {
      if (controller.signal.aborted) return;
      if (status) {
        setPrefs(status.preferences);
        setVapidPublicKey(status.vapidPublicKey);
        setVapidConfigured(status.vapidConfigured);
      } else {
        const localFallback = readLocalNotificationPreferences();
        if (localFallback) setPrefs(localFallback);
      }
      setPermission(getPermissionState());
      setDeviceSubscribed(Boolean(activeSub));
      setLoading(false);
    });

    return () => controller.abort();
  }, []);

  async function savePreferences(next: NotificationPreferences) {
    setPrefs(next);
    setErrorMessage("");
    try {
      const updated = await updateNotificationPreferences(next);
      setPrefs(updated.preferences);
    } catch {
      setErrorMessage(
        "Preferencias guardadas solo en este navegador; no pudimos sincronizar con el servidor.",
      );
    }
  }

  async function registerDevicePush(): Promise<void> {
    if (!("Notification" in window)) {
      setStatusMessage(
        "Avisos en la app activos. Este navegador no admite notificaciones externas.",
      );
      return;
    }

    const perm =
      Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
    setPermission(perm);

    if (perm !== "granted") {
      setStatusMessage(
        "Avisos en la app activos. El navegador bloqueó las notificaciones externas.",
      );
      return;
    }

    if (!vapidConfigured || !vapidPublicKey) {
      setStatusMessage(
        "Avisos en la app activos. Faltan llaves VAPID en el backend para Push externo.",
      );
      return;
    }

    try {
      await subscribeDevicePush(vapidPublicKey);
      setDeviceSubscribed(true);
      setStatusMessage("Notificaciones Push y en la app activas en este dispositivo.");
    } catch (cause) {
      setDeviceSubscribed(false);
      setStatusMessage(
        cause instanceof Error
          ? `Avisos en la app activos. Push externo pendiente: ${cause.message}`
          : "Avisos en la app activos.",
      );
    }
  }

  async function handleActivateDevicePush() {
    if (busy) return;
    setBusy(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      await registerDevicePush();
    } finally {
      setBusy(false);
    }
  }

  async function toggleEnabled(nextEnabled: boolean) {
    if (busy) return;
    setBusy(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      await savePreferences({ ...prefs, enabled: nextEnabled });

      if (nextEnabled) {
        await registerDevicePush();
      } else {
        if (deviceSubscribed) {
          try {
            await unsubscribeDevicePush();
            setDeviceSubscribed(false);
          } catch {
            // Se conserva apagado en preferencias aunque el endpoint local falle.
          }
        }
        setStatusMessage("Notificaciones desactivadas.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function selectLeadMinutes(minutes: LeadMinutes) {
    if (prefs.leadMinutes === minutes || busy) return;
    await savePreferences({ ...prefs, leadMinutes: minutes });
    setStatusMessage(`Anticipación actualizada a ${minutes} minutos.`);
  }

  function buildSampleReminder(): NotificationReminderItem {
    const firstClass = session.academics.programs[0]?.schedule?.classes[0];
    if (firstClass) {
      const location =
        [firstClass.room, firstClass.building, firstClass.campus]
          .map((part) => part.trim())
          .filter(Boolean)
          .join(" · ") || "Campus UCT";
      const eventTime = `${firstClass.startTime}–${firstClass.endTime}`;
      return {
        key: `preview-${Date.now()}`,
        title: `Clase en ${prefs.leadMinutes} min`,
        body: `${firstClass.courseName} · ${location} · ${eventTime}`,
        url: "/horarios",
        eventType: "class",
        subject: firstClass.courseName,
        location,
        eventTime,
        leadLabel: `En ${prefs.leadMinutes} min`,
      };
    }
    return {
      key: `preview-${Date.now()}`,
      title: `Clase en ${prefs.leadMinutes} min`,
      body: "Programación I · CT-201 · Campus San Juan Pablo II · 08:30–10:00",
      url: "/horarios",
      eventType: "class",
      subject: "Programación I",
      location: "CT-201 · Campus San Juan Pablo II",
      eventTime: "08:30–10:00",
      leadLabel: `En ${prefs.leadMinutes} min`,
    };
  }

  async function handleTestNotification() {
    if (busy) return;
    setBusy(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      if (deviceSubscribed) {
        const result = await sendTestNotification();
        if (result.sent > 0) {
          setStatusMessage(
            `Notificación enviada (${result.sent} dispositivo${result.sent === 1 ? "" : "s"}).`,
          );
          return;
        }
      }

      showAcademicNotificationToast({
        reminder: buildSampleReminder(),
        onNavigate: (url) => router.push(url),
      });
      setStatusMessage("Vista previa mostrada dentro de la app.");
    } catch {
      setErrorMessage("No pudimos enviar la notificación de prueba.");
    } finally {
      setBusy(false);
    }
  }

  const pushBadgeText = !mounted
    ? "Comprobando…"
    : deviceSubscribed
      ? "Push activo"
      : permission === "denied"
        ? "Permiso bloqueado"
        : "Solo en la app";

  return (
    <div className="divide-y divide-uct-border rounded-2xl border border-uct-border bg-uct-card">
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                id="notif-main-label"
                className="text-sm font-semibold text-uct-base-text"
              >
                Activar recordatorios
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                  deviceSubscribed
                    ? "bg-uct-primary-light text-uct-navy dark:text-uct-base-text"
                    : "border border-uct-border text-uct-text-secondary",
                )}
              >
                {deviceSubscribed ? (
                  <MdNotificationsActive
                    aria-hidden="true"
                    className="size-3.5 text-uct-primary-text"
                  />
                ) : (
                  <MdNotificationsOff aria-hidden="true" className="size-3.5" />
                )}
                <span>{pushBadgeText}</span>
              </span>
            </div>
            <p
              id="notif-main-desc"
              className="text-xs leading-relaxed text-uct-text-secondary"
            >
              Muestra asignatura, lugar y hora antes del inicio, incluso con la app cerrada.
            </p>
          </div>
          <SettingsSwitch
            checked={prefs.enabled}
            disabled={loading || busy}
            ariaLabelledBy="notif-main-label"
            ariaDescribedBy="notif-main-desc"
            onChange={(next) => void toggleEnabled(next)}
          />
        </div>

        {mounted && mode === "ios" && (
          <p className="text-xs leading-relaxed text-uct-text-secondary">
            En iPhone e iPad, los avisos externos requieren instalar antes la app desde Compartir → Agregar a inicio.
          </p>
        )}

        {mounted &&
          !loading &&
          prefs.enabled &&
          !deviceSubscribed &&
          permission !== "unsupported" && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="min-w-0 flex-1 text-xs leading-relaxed text-uct-text-secondary">
                Este navegador aún no recibe avisos con la app cerrada.
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                aria-busy={busy}
                onClick={() => void handleActivateDevicePush()}
                className="min-h-11 shrink-0"
              >
                <MdNotificationsActive aria-hidden="true" />
                <span>Activar Push aquí</span>
              </Button>
            </div>
          )}
      </div>

      {prefs.enabled && (
        <>
          <div className="space-y-2.5 p-4 sm:p-5">
            <div className="space-y-0.5">
              <p id="notif-lead-label" className="text-sm font-semibold text-uct-base-text">
                Anticipación del aviso
              </p>
              <p className="text-xs text-uct-text-secondary">
                Minutos antes del comienzo de tu actividad.
              </p>
            </div>

            <div
              role="group"
              aria-labelledby="notif-lead-label"
              className="grid grid-cols-3 gap-2 sm:grid-cols-5"
            >
              {LEAD_MINUTE_OPTIONS.map((minutes) => {
                const selected = prefs.leadMinutes === minutes;
                return (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={selected}
                    disabled={loading || busy}
                    onClick={() => void selectLeadMinutes(minutes)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-xl border px-3 text-sm font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-50 motion-reduce:transition-none",
                      selected
                        ? "border-uct-primary bg-uct-primary-light text-uct-navy dark:text-uct-base-text"
                        : "border-uct-border bg-uct-bg text-uct-text-secondary hover:text-uct-base-text",
                    )}
                  >
                    {minutes} min
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-uct-border">
            <div className="flex items-center justify-between gap-4 p-4 sm:px-5">
              <div className="min-w-0">
                <p id="notif-classes-label" className="text-sm font-semibold text-uct-base-text">
                  Próxima clase
                </p>
                <p id="notif-classes-desc" className="text-xs text-uct-text-secondary">
                  Asignatura, sala o edificio y bloque horario.
                </p>
              </div>
              <SettingsSwitch
                checked={prefs.notifyClasses}
                disabled={loading || busy}
                ariaLabelledBy="notif-classes-label"
                ariaDescribedBy="notif-classes-desc"
                onChange={(next) => void savePreferences({ ...prefs, notifyClasses: next })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 p-4 sm:px-5">
              <div className="min-w-0">
                <p id="notif-appts-label" className="text-sm font-semibold text-uct-base-text">
                  Reuniones con docentes
                </p>
                <p id="notif-appts-desc" className="text-xs text-uct-text-secondary">
                  Citas confirmadas o pendientes en Atención.
                </p>
              </div>
              <SettingsSwitch
                checked={prefs.notifyAppointments}
                disabled={loading || busy}
                ariaLabelledBy="notif-appts-label"
                ariaDescribedBy="notif-appts-desc"
                onChange={(next) =>
                  void savePreferences({ ...prefs, notifyAppointments: next })
                }
              />
            </div>
          </div>

          <div className="space-y-2 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-uct-base-text">Probar aviso</p>
                <p className="text-xs text-uct-text-secondary">
                  Envía una notificación de ejemplo ahora mismo.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={loading || busy}
                aria-busy={busy}
                onClick={() => void handleTestNotification()}
                className="min-h-11 shrink-0"
              >
                <MdSend aria-hidden="true" />
                <span>Enviar prueba</span>
              </Button>
            </div>

            {statusMessage && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-medium text-uct-success-text"
              >
                {statusMessage}
              </p>
            )}
            {errorMessage && (
              <p role="alert" className="text-xs font-medium text-uct-danger-text">
                {errorMessage}
              </p>
            )}
          </div>
        </>
      )}

      {!prefs.enabled && (statusMessage || errorMessage) && (
        <div className="p-4 sm:px-5">
          {statusMessage && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-uct-success-text"
            >
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="text-xs font-medium text-uct-danger-text">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
