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

const emptySubscribe = () => () => {};
const cardClass =
  "space-y-4 rounded-2xl border border-uct-border bg-uct-card p-4 shadow-xs sm:p-5";
const headingClass = "font-heading text-base font-semibold text-uct-base-text";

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
        "Avisos dentro de la app activados. Este navegador no admite notificaciones del sistema.",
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
        "Avisos dentro de la app activados. El navegador bloqueó las notificaciones externas.",
      );
      return;
    }

    if (!vapidConfigured || !vapidPublicKey) {
      setStatusMessage(
        "Avisos dentro de la app activados. Falta configurar llaves VAPID en el backend para Push externo.",
      );
      return;
    }

    try {
      await subscribeDevicePush(vapidPublicKey);
      setDeviceSubscribed(true);
      setStatusMessage(
        "Notificaciones Push y dentro de la app activadas en este dispositivo.",
      );
    } catch (cause) {
      setDeviceSubscribed(false);
      setStatusMessage(
        cause instanceof Error
          ? `Avisos dentro de la app activos. Push externo pendiente: ${cause.message}`
          : "Avisos dentro de la app activos.",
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

  async function toggleEnabled() {
    if (busy) return;
    setBusy(true);
    setStatusMessage("");
    setErrorMessage("");

    const nextEnabled = !prefs.enabled;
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
      ? "Push activo en este dispositivo"
      : permission === "denied"
        ? "Permiso bloqueado en el navegador"
        : "Solo avisos con app abierta";

  return (
    <div className="space-y-4">
      <section aria-labelledby="notif-main-heading" className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 id="notif-main-heading" className={headingClass}>
              Recordatorios de clases y reuniones
            </h2>
            <p className="text-sm text-uct-text-secondary">
              Recibe avisos antes de tu próxima clase o reunión con docente, incluso con la aplicación cerrada.
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
              deviceSubscribed
                ? "bg-uct-primary-light text-uct-base-text"
                : "border border-uct-border bg-uct-bg text-uct-text-secondary",
            )}
          >
            {deviceSubscribed ? (
              <MdNotificationsActive aria-hidden="true" className="size-4 text-uct-primary" />
            ) : (
              <MdNotificationsOff aria-hidden="true" className="size-4" />
            )}
            <span>{pushBadgeText}</span>
          </span>
        </div>

        {mounted && mode === "ios" && (
          <p className="rounded-xl border border-uct-border bg-uct-bg p-3 text-xs leading-relaxed text-uct-text-secondary">
            En iPhone e iPad, las notificaciones externas solo funcionan si instalas primero la app desde Compartir → Agregar a pantalla de inicio.
          </p>
        )}

        <div className="flex items-center justify-between gap-4 rounded-xl bg-uct-bg p-3.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-uct-base-text">
              Activar notificaciones
            </p>
            <p className="text-xs text-uct-text-secondary">
              Muestra asignatura, lugar y hora antes del inicio.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.enabled}
            aria-label="Activar notificaciones"
            disabled={loading || busy}
            onClick={toggleEnabled}
            className={cn(
              "relative inline-flex min-h-11 min-w-14 shrink-0 items-center rounded-full border p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-50 motion-reduce:transition-none",
              prefs.enabled
                ? "border-uct-navy bg-uct-navy justify-end"
                : "border-uct-border bg-uct-card justify-start",
            )}
          >
            <span
              className={cn(
                "size-6 rounded-full transition-transform motion-reduce:transition-none",
                prefs.enabled ? "bg-white" : "bg-uct-text-secondary",
              )}
            />
          </button>
        </div>

        {mounted && !loading && prefs.enabled && !deviceSubscribed && permission !== "unsupported" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-uct-border bg-uct-bg p-3.5">
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-uct-text-secondary">
              Este navegador todavía no está vinculado para recibir alertas externas cuando la app esté cerrada.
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
              <span>Activar Push en este dispositivo</span>
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="notif-lead-heading" className={cardClass}>
        <div className="space-y-1">
          <h2 id="notif-lead-heading" className={headingClass}>
            Anticipación del aviso
          </h2>
          <p className="text-sm text-uct-text-secondary">
            Elige cuántos minutos antes quieres recibir el recordatorio.
          </p>
        </div>

        <div
          role="group"
          aria-label="Minutos de anticipación"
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
                  "min-h-11 rounded-xl border px-3 text-sm font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-50 motion-reduce:transition-none",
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
      </section>

      <section aria-labelledby="notif-types-heading" className={cardClass}>
        <h2 id="notif-types-heading" className={headingClass}>
          Eventos incluidos
        </h2>

        <div className="space-y-2.5">
          <PreferenceRow
            label="Próxima clase"
            description="Nombre de la asignatura, sala o edificio y bloque horario."
            checked={prefs.notifyClasses}
            disabled={loading || busy}
            onToggle={() =>
              void savePreferences({ ...prefs, notifyClasses: !prefs.notifyClasses })
            }
          />
          <PreferenceRow
            label="Reuniones con docentes"
            description="Citas confirmadas o pendientes registradas en Atención."
            checked={prefs.notifyAppointments}
            disabled={loading || busy}
            onToggle={() =>
              void savePreferences({
                ...prefs,
                notifyAppointments: !prefs.notifyAppointments,
              })
            }
          />
        </div>

        <div className="pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={loading || busy}
            aria-busy={busy}
            onClick={() => void handleTestNotification()}
            className="min-h-11"
          >
            <MdSend aria-hidden="true" />
            <span>Enviar notificación de prueba</span>
          </Button>
        </div>

        {statusMessage && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-uct-success-text">
            {statusMessage}
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="text-xs font-medium text-uct-danger-text">
            {errorMessage}
          </p>
        )}
      </section>
    </div>
  );
}

function PreferenceRow({
  label,
  description,
  checked,
  disabled,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-uct-bg p-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-uct-base-text">{label}</p>
        <p className="text-xs text-uct-text-secondary">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          "relative inline-flex min-h-11 min-w-14 shrink-0 items-center rounded-full border p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-50 motion-reduce:transition-none",
          checked
            ? "border-uct-navy bg-uct-navy justify-end"
            : "border-uct-border bg-uct-card justify-start",
        )}
      >
        <span
          className={cn(
            "size-6 rounded-full transition-transform motion-reduce:transition-none",
            checked ? "bg-white" : "bg-uct-text-secondary",
          )}
        />
      </button>
    </div>
  );
}
