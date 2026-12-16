"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import {
  MdAdd,
  MdCheck,
  MdDarkMode,
  MdLightMode,
  MdLogout,
  MdRemove,
  MdSettingsBrightness,
} from "react-icons/md";
import { UserAvatar } from "@/components/app/user-avatar";
import {
  maxTextSize,
  minTextSize,
  textSizeStep,
  useAccessibility,
  usePrefersReducedMotion,
} from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { authRequest } from "@/features/auth/client";
import { clearAppointmentsStore } from "@/hooks/use-appointments";
import { clearOfflineSnapshot } from "@/lib/offline-snapshot";
import { cn } from "@/lib/utils";
import { NotificationSettings } from "./components/notification-settings";
import { PwaInstallCard } from "@/components/app/pwa-install-card";
import { SettingsSwitch } from "./components/settings-switch";
import { useProfile } from "./hooks/use-profile";
import { settingsGroups } from "./settings-sections";

const themes = [
  { id: "light", label: "Claro", icon: MdLightMode },
  { id: "dark", label: "Oscuro", icon: MdDarkMode },
  { id: "system", label: "Sistema", icon: MdSettingsBrightness },
] as const;

const emptySubscribe = () => () => {};
const groupSurfaceClass =
  "divide-y divide-uct-border rounded-2xl border border-uct-border bg-uct-card";
const groupHeadingClass =
  "font-heading text-base font-semibold tracking-[-0.01em] text-uct-base-text";
const textSizeFormat = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
const stepButtonClass =
  "size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-uct-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

export function SettingsPageContent() {
  return (
    <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
      <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
        <nav aria-label="Grupos de configuración">
          <ul
            role="list"
            className="space-y-1 rounded-2xl border border-uct-border bg-uct-card p-2"
          >
            {settingsGroups.map(({ id, title, icon: Icon }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-uct-text-secondary transition-colors hover:bg-uct-bg hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-uct-primary-text" />
                  <span className="truncate">{title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 max-w-2xl space-y-7 lg:col-span-8">
        <h1 className="font-heading text-2xl font-bold tracking-[-0.02em] text-uct-base-text wrap-anywhere">
          Configuración
        </h1>

        <section
          id="cuenta"
          aria-labelledby="settings-group-cuenta"
          className="scroll-mt-24 space-y-2.5"
        >
          <h2 id="settings-group-cuenta" className={groupHeadingClass}>
            Cuenta
          </h2>
          <AccountGroup />
        </section>

        <section
          id="pantalla"
          aria-labelledby="settings-group-pantalla"
          className="scroll-mt-24 space-y-2.5"
        >
          <h2 id="settings-group-pantalla" className={groupHeadingClass}>
            Pantalla y lectura
          </h2>
          <DisplayAndReadingGroup />
        </section>

        <section
          id="notificaciones"
          aria-labelledby="settings-group-notificaciones"
          className="scroll-mt-24 space-y-2.5"
        >
          <h2 id="settings-group-notificaciones" className={groupHeadingClass}>
            Notificaciones
          </h2>
          <NotificationSettings />
        </section>

        <section
          id="aplicacion"
          aria-labelledby="settings-group-aplicacion"
          className="scroll-mt-24 space-y-2.5"
        >
          <h2 id="settings-group-aplicacion" className={groupHeadingClass}>
            Aplicación y datos
          </h2>
          <AppAndDataGroup />
        </section>
      </div>
    </div>
  );
}

function AccountGroup() {
  const { user, photoUrl, initials } = useProfile();
  const [logoutStatus, setLogoutStatus] = useState<"idle" | "pending" | "failed">("idle");

  async function logout() {
    if (logoutStatus === "pending") return;
    setLogoutStatus("pending");
    try {
      await authRequest("logout");
      clearOfflineSnapshot();
      clearAppointmentsStore();
      window.location.replace("/login");
    } catch {
      setLogoutStatus("failed");
    }
  }

  return (
    <div className={groupSurfaceClass}>
      <div className="flex items-start gap-3.5 p-4 sm:p-5">
        <UserAvatar photoUrl={photoUrl} initials={initials} size="md" decorative />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-semibold text-uct-base-text wrap-anywhere">
            {user.name}
          </p>
          <p className="text-xs text-uct-text-secondary wrap-anywhere">{user.email}</p>
          {user.rut && (
            <p className="text-xs text-uct-text-secondary tabular-nums">RUT {user.rut}</p>
          )}
          <p className="text-xs text-uct-text-secondary wrap-anywhere">{user.program}</p>
        </div>
      </div>

      <div className="space-y-2 p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-semibold text-uct-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
          >
            Ver datos de sesión
          </Link>
          <Button
            type="button"
            variant="outline"
            disabled={logoutStatus === "pending"}
            aria-busy={logoutStatus === "pending"}
            onClick={logout}
            className="min-h-11 text-uct-danger-text hover:text-uct-danger-text"
          >
            <MdLogout aria-hidden="true" />
            <span>{logoutStatus === "pending" ? "Cerrando sesión…" : "Cerrar sesión"}</span>
          </Button>
        </div>

        {logoutStatus === "failed" && (
          <p role="alert" className="text-xs font-medium text-uct-danger-text">
            No pudimos cerrar tu sesión. Inténtalo nuevamente.
          </p>
        )}
      </div>
    </div>
  );
}

function DisplayAndReadingGroup() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const {
    textSize,
    setTextSize,
    underlineLinks,
    setUnderlineLinks,
    reduceMotion: reduceMotionPref,
    setReduceMotion,
  } = useAccessibility();
  const reducedMotion = usePrefersReducedMotion();
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [themeAnnouncement, setThemeAnnouncement] = useState("");
  const [textSaveFailed, setTextSaveFailed] = useState(false);
  const [linksSaveFailed, setLinksSaveFailed] = useState(false);
  const [motionSaveFailed, setMotionSaveFailed] = useState(false);
  const [textAnnouncement, setTextAnnouncement] = useState("");
  const [linksAnnouncement, setLinksAnnouncement] = useState("");
  const [motionAnnouncement, setMotionAnnouncement] = useState("");

  const activeIndex = mounted ? themes.findIndex((t) => t.id === theme) : -1;
  const focusIndex = activeIndex >= 0 ? activeIndex : 0;
  const currentTextSize = mounted ? textSize : minTextSize;
  const displayedTextSize = textSizeFormat.format(currentTextSize);
  const isUnderlined = mounted && underlineLinks;
  const isMotionReduced = mounted && reduceMotionPref;

  function changeTheme(value: string, label: string) {
    if (theme === value) return;
    setThemeAnnouncement(`Tema visual cambiado a ${label}.`);
    if (reducedMotion) {
      setTheme(value);
    } else if (typeof document.startViewTransition === "function") {
      document.startViewTransition(() => setTheme(value));
    } else {
      document.documentElement.classList.add("theme-transitioning");
      setTheme(value);
      window.setTimeout(
        () => document.documentElement.classList.remove("theme-transitioning"),
        300,
      );
    }
  }

  function handleRadioKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!mounted) return;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % themes.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + themes.length) % themes.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = themes.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const target = themes[nextIndex];
    radioRefs.current[nextIndex]?.focus();
    changeTheme(target.id, target.label);
  }

  function changeTextSize(value: number) {
    if (value < minTextSize || value > maxTextSize) return;
    setTextSaveFailed(!setTextSize(value));
    setTextAnnouncement(
      `Tamaño del texto ajustado a ${textSizeFormat.format(value)} por ciento.`,
    );
  }

  function handleUnderlineChange(checked: boolean) {
    setLinksSaveFailed(!setUnderlineLinks(checked));
    setLinksAnnouncement(
      checked ? "Subrayado de enlaces activado." : "Subrayado de enlaces desactivado.",
    );
  }

  function handleMotionChange(checked: boolean) {
    setMotionSaveFailed(!setReduceMotion(checked));
    setMotionAnnouncement(
      checked
        ? "Reducción de animaciones activada."
        : "Reducción de animaciones desactivada.",
    );
  }

  return (
    <div className={groupSurfaceClass}>
      <div className="space-y-2.5 p-4 sm:p-5">
        <p id="settings-theme-legend" className="text-sm font-semibold text-uct-base-text">
          Tema visual
        </p>
        <div
          role="radiogroup"
          aria-labelledby="settings-theme-legend"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(6.5rem*var(--uct-text-scale,1))),1fr))] gap-1 rounded-xl border border-uct-border bg-uct-bg p-1"
        >
          {themes.map(({ id, label, icon: Icon }, index) => {
            const selected = mounted && theme === id;

            return (
              <button
                key={id}
                ref={(el) => {
                  radioRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!mounted}
                tabIndex={index === focusIndex ? 0 : -1}
                onClick={() => changeTheme(id, label)}
                onKeyDown={(event) => handleRadioKeyDown(event, index)}
                className={cn(
                  "relative min-h-11 min-w-0 cursor-pointer rounded-lg px-2 py-2 text-xs transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-uct-primary motion-reduce:transition-none",
                  selected
                    ? "font-bold text-uct-navy dark:text-uct-base-text"
                    : "font-medium text-uct-text-secondary hover:text-uct-base-text",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="settings-theme-indicator"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 30 }
                    }
                    className="absolute inset-0 rounded-lg border border-uct-primary/40 bg-uct-primary-light"
                  />
                )}
                <span className="relative flex flex-wrap items-center justify-center gap-1.5 text-center">
                  {selected ? (
                    <MdCheck
                      aria-hidden="true"
                      className="size-4 shrink-0 text-uct-primary-text dark:text-uct-base-text"
                    />
                  ) : (
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  <span className="wrap-anywhere">{label}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {themeAnnouncement}
        </p>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <label
            htmlFor="settings-text-size"
            className="text-sm font-semibold text-uct-base-text"
          >
            Tamaño del texto
          </label>
          <output
            htmlFor="settings-text-size"
            className="text-sm font-semibold text-uct-base-text tabular-nums"
          >
            {displayedTextSize} %
          </output>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            aria-label="Reducir tamaño del texto"
            aria-disabled={currentTextSize === minTextSize}
            disabled={!mounted}
            onClick={() => changeTextSize(currentTextSize - textSizeStep)}
            className={stepButtonClass}
          >
            <MdRemove aria-hidden="true" />
          </Button>
          <input
            id="settings-text-size"
            type="range"
            min={minTextSize}
            max={maxTextSize}
            step={textSizeStep}
            value={currentTextSize}
            disabled={!mounted}
            aria-valuetext={`${displayedTextSize} por ciento`}
            onChange={(event) => changeTextSize(event.currentTarget.valueAsNumber)}
            className="h-11 w-full min-w-0 flex-1 cursor-pointer rounded-lg accent-uct-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
          />
          <Button
            type="button"
            variant="outline"
            aria-label="Aumentar tamaño del texto"
            aria-disabled={currentTextSize === maxTextSize}
            disabled={!mounted}
            onClick={() => changeTextSize(currentTextSize + textSizeStep)}
            className={stepButtonClass}
          >
            <MdAdd aria-hidden="true" />
          </Button>
        </div>

        {mounted && currentTextSize !== minTextSize && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => changeTextSize(minTextSize)}
              className="min-h-11 text-xs"
            >
              Restablecer al 100 %
            </Button>
          </div>
        )}

        <p role="status" aria-live="polite" className="sr-only">
          {textAnnouncement}
        </p>
        <p
          role="alert"
          className={textSaveFailed ? "text-xs font-medium text-uct-danger-text" : "sr-only"}
        >
          {textSaveFailed ? "El cambio se aplicó, pero el navegador no pudo guardarlo." : ""}
        </p>
      </div>

      <div className="space-y-1.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p id="settings-links-label" className="text-sm font-semibold text-uct-base-text">
              Subrayar enlaces
            </p>
            <p id="settings-links-description" className="text-xs text-uct-text-secondary">
              Distingue los enlaces del texto sin depender solo del color.
            </p>
          </div>
          <SettingsSwitch
            checked={isUnderlined}
            disabled={!mounted}
            ariaLabelledBy="settings-links-label"
            ariaDescribedBy="settings-links-description"
            onChange={handleUnderlineChange}
          />
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {linksAnnouncement}
        </p>
        <p
          role="alert"
          className={linksSaveFailed ? "text-xs font-medium text-uct-danger-text" : "sr-only"}
        >
          {linksSaveFailed ? "El cambio se aplicó, pero el navegador no pudo guardarlo." : ""}
        </p>
      </div>

      <div className="space-y-1.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p id="settings-motion-label" className="text-sm font-semibold text-uct-base-text">
              Reducir animaciones
            </p>
            <p id="settings-motion-description" className="text-xs text-uct-text-secondary">
              Minimiza transiciones y efectos de movimiento en la aplicación.
            </p>
          </div>
          <SettingsSwitch
            checked={isMotionReduced}
            disabled={!mounted}
            ariaLabelledBy="settings-motion-label"
            ariaDescribedBy="settings-motion-description"
            onChange={handleMotionChange}
          />
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {motionAnnouncement}
        </p>
        <p
          role="alert"
          className={motionSaveFailed ? "text-xs font-medium text-uct-danger-text" : "sr-only"}
        >
          {motionSaveFailed ? "El cambio se aplicó, pero el navegador no pudo guardarlo." : ""}
        </p>
      </div>
    </div>
  );
}

function AppAndDataGroup() {
  const { user } = useProfile();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [localDataStatus, setLocalDataStatus] = useState<"idle" | "cleared" | "failed">(
    "idle",
  );
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const clearTriggerRef = useRef<HTMLButtonElement>(null);

  function requestConfirmation() {
    setLocalDataStatus("idle");
    setConfirmingClear(true);
    window.requestAnimationFrame(() => cancelBtnRef.current?.focus());
  }

  function cancelConfirmation() {
    setConfirmingClear(false);
    window.requestAnimationFrame(() => clearTriggerRef.current?.focus());
  }

  function clearLocalData() {
    setConfirmingClear(false);
    try {
      localStorage.removeItem("uct.solicitudes.v1");
      localStorage.removeItem(`uct.user.photo.v1.${user.id}`);
      clearOfflineSnapshot();
      window.dispatchEvent(new Event("uct.solicitudes.changed"));
      setLocalDataStatus("cleared");
    } catch {
      setLocalDataStatus("failed");
    }
    window.requestAnimationFrame(() => clearTriggerRef.current?.focus());
  }

  return (
    <div className={groupSurfaceClass}>
      <PwaInstallCard embedded />

      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="text-sm font-semibold text-uct-base-text">
            Validación de la app
          </h3>
          <p className="text-xs text-uct-text-secondary">
            Comparte tu experiencia y datos técnicos del equipo de prueba.
          </p>
        </div>
        <Link
          href="/validacion"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-uct-border bg-uct-card px-4 text-xs font-semibold text-uct-base-text transition-colors hover:bg-uct-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
        >
          Evaluar
        </Link>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="text-sm font-semibold text-uct-base-text">
              Datos de este navegador
            </h3>
            <p id="settings-clean-description" className="text-xs text-uct-text-secondary">
              Solicitudes de atención y copia académica sin conexión.
            </p>
          </div>
          {!confirmingClear && (
            <Button
              ref={clearTriggerRef}
              type="button"
              variant="outline"
              onClick={requestConfirmation}
              aria-describedby="settings-clean-description"
              className="min-h-11 shrink-0"
            >
              Limpiar datos locales
            </Button>
          )}
        </div>

        {confirmingClear && (
          <div
            role="group"
            aria-labelledby="settings-confirm-clean"
            className="space-y-3 border-t border-uct-border pt-3"
          >
            <p
              id="settings-confirm-clean"
              className="text-sm font-medium text-uct-base-text wrap-anywhere"
            >
              ¿Eliminar las solicitudes y la copia offline guardadas en este navegador?
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={clearLocalData}
                className="min-h-11 border-uct-danger-text/40 text-uct-danger-text hover:bg-uct-danger-text/10 hover:text-uct-danger-text"
              >
                Sí, eliminar
              </Button>
              <Button
                ref={cancelBtnRef}
                type="button"
                variant="outline"
                onClick={cancelConfirmation}
                className="min-h-11"
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        <p
          role="status"
          aria-live="polite"
          className={
            localDataStatus === "cleared"
              ? "text-xs font-medium text-uct-success-text"
              : "sr-only"
          }
        >
          {localDataStatus === "cleared" ? "Datos locales eliminados." : ""}
        </p>
        <p
          role="alert"
          className={
            localDataStatus === "failed"
              ? "text-xs font-medium text-uct-danger-text"
              : "sr-only"
          }
        >
          {localDataStatus === "failed"
            ? "No pudimos eliminar todos los datos locales."
            : ""}
        </p>
      </div>
    </div>
  );
}
