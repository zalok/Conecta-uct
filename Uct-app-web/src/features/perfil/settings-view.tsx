"use client";

import { maxTextSize, minTextSize, textSizeStep, useAccessibility } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { authRequest } from "@/features/auth/client";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import {
  MdAdd,
  MdCheck,
  MdDarkMode,
  MdLightMode,
  MdLogout,
  MdRemove,
  MdSettingsBrightness,
} from "react-icons/md";
import { useProfile } from "./hooks/use-profile";
import { settingsSections, type SettingsSection } from "./settings-sections";

const themes = [
  { id: "light", label: "Claro", icon: MdLightMode },
  { id: "dark", label: "Oscuro", icon: MdDarkMode },
  { id: "system", label: "Sistema", icon: MdSettingsBrightness },
] as const;

const emptySubscribe = () => () => {};
const sectionClass = "space-y-3 rounded-2xl border border-uct-border bg-uct-card p-4 shadow-xs sm:p-5";
const headingClass = "font-heading text-base font-semibold text-uct-base-text";
const textSizeFormat = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
const stepButtonClass = "size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-uct-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UCT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function AppearanceSettings() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const activeIndex = mounted ? themes.findIndex((t) => t.id === theme) : -1;
  const focusIndex = activeIndex >= 0 ? activeIndex : 0;

  function changeTheme(value: string, label: string) {
    if (theme === value) return;
    setAnnouncement(`Tema visual cambiado a ${label}.`);
    if (reducedMotion) {
      setTheme(value);
    } else if (typeof document.startViewTransition === "function") {
      document.startViewTransition(() => setTheme(value));
    } else {
      document.documentElement.classList.add("theme-transitioning");
      setTheme(value);
      window.setTimeout(() => document.documentElement.classList.remove("theme-transitioning"), 300);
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

  return (
    <section aria-labelledby="settings-theme-legend" className={sectionClass}>
      <h2 id="settings-theme-legend" className={headingClass}>Tema visual</h2>
      <div
        role="radiogroup"
        aria-labelledby="settings-theme-legend"
        className="grid grid-cols-3 gap-1 rounded-xl border border-uct-border bg-uct-bg p-1"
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
                  transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-lg border border-uct-primary/40 bg-uct-primary-light"
                />
              )}
              <span className="relative flex items-center justify-center gap-1.5 whitespace-nowrap">
                {selected ? (
                  <MdCheck aria-hidden="true" className="size-4 shrink-0 text-uct-primary dark:text-uct-base-text" />
                ) : (
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                )}
                <span className="truncate">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}

function AccessibilitySettings() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { textSize, setTextSize, underlineLinks, setUnderlineLinks } = useAccessibility();
  const [textSaveFailed, setTextSaveFailed] = useState(false);
  const [linksSaveFailed, setLinksSaveFailed] = useState(false);
  const [textAnnouncement, setTextAnnouncement] = useState("");
  const [linksAnnouncement, setLinksAnnouncement] = useState("");
  const currentTextSize = mounted ? textSize : minTextSize;
  const displayedTextSize = textSizeFormat.format(currentTextSize);
  const isUnderlined = mounted && underlineLinks;

  function changeTextSize(value: number) {
    if (value < minTextSize || value > maxTextSize) return;
    setTextSaveFailed(!setTextSize(value));
    setTextAnnouncement(`Tamaño del texto ajustado a ${textSizeFormat.format(value)} por ciento.`);
  }

  function handleUnderlineChange(checked: boolean) {
    setLinksSaveFailed(!setUnderlineLinks(checked));
    setLinksAnnouncement(checked ? "Subrayado de enlaces activado." : "Subrayado de enlaces desactivado.");
  }

  return (
    <>
      <section aria-labelledby="settings-text-size-label" className={sectionClass}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="settings-text-size-label" className={headingClass}>
            <label htmlFor="settings-text-size">Tamaño del texto</label>
          </h2>
          <output htmlFor="settings-text-size" className="text-sm font-semibold tabular-nums">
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
        {textSaveFailed && (
          <p role="status" className="text-xs font-medium text-uct-danger-text">
            El cambio se aplicó, pero el navegador no pudo guardarlo.
          </p>
        )}
      </section>

      <section aria-labelledby="settings-links-label" className={sectionClass}>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
          <span className="min-w-0 flex-1">
            <span id="settings-links-label" className={cn("block", headingClass)}>
              Subrayar enlaces
            </span>
            <span id="settings-links-description" className="block text-xs text-uct-text-secondary">
              Distingue los enlaces del resto del contenido sin depender solo del color.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-describedby="settings-links-description"
            checked={isUnderlined}
            disabled={!mounted}
            onChange={(event) => handleUnderlineChange(event.currentTarget.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors motion-reduce:transition-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-uct-primary peer-disabled:opacity-50",
              isUnderlined
                ? "border-uct-primary bg-uct-primary"
                : "border-uct-text-secondary bg-uct-bg",
            )}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full transition-transform motion-reduce:transition-none",
                isUnderlined
                  ? "translate-x-6 bg-uct-card text-uct-primary"
                  : "translate-x-0 bg-uct-text-secondary text-uct-card",
              )}
            >
              {isUnderlined && <MdCheck className="size-4" />}
            </span>
          </span>
        </label>
        <p role="status" aria-live="polite" className="sr-only">
          {linksAnnouncement}
        </p>
        {linksSaveFailed && (
          <p role="status" className="text-xs font-medium text-uct-danger-text">
            El cambio se aplicó, pero el navegador no pudo guardarlo.
          </p>
        )}
      </section>
    </>
  );
}

function AccountSettings() {
  const { user } = useProfile();
  const [logoutStatus, setLogoutStatus] = useState<"idle" | "pending" | "failed">("idle");
  const monogram = getInitials(user.name);

  async function logout() {
    if (logoutStatus === "pending") return;
    setLogoutStatus("pending");
    try {
      await authRequest("logout");
      window.location.replace("/login");
    } catch {
      setLogoutStatus("failed");
    }
  }

  return (
    <section aria-labelledby="settings-account" className={sectionClass}>
      <h2 id="settings-account" className={headingClass}>Sesión activa</h2>
      <div className="flex items-start gap-3 rounded-xl bg-uct-bg p-3.5">
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-uct-primary-light font-heading text-sm font-bold text-uct-navy select-none dark:text-uct-base-text"
        >
          {monogram}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-semibold text-uct-base-text wrap-anywhere">{user.name}</p>
          <p className="text-xs text-uct-text-secondary wrap-anywhere">{user.email}</p>
          {user.rut && (
            <p className="text-xs text-uct-text-secondary tabular-nums">RUT {user.rut}</p>
          )}
          <p className="text-xs text-uct-text-secondary wrap-anywhere">{user.program}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-semibold text-uct-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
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
          {logoutStatus === "pending" ? "Cerrando sesión…" : "Cerrar sesión"}
        </Button>
      </div>
      {logoutStatus === "failed" && (
        <p role="alert" className="text-sm font-medium text-uct-danger-text">
          No pudimos cerrar tu sesión. Inténtalo nuevamente.
        </p>
      )}
    </section>
  );
}

function LocalDataSettings() {
  const { removeProfilePhoto } = useProfile();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [localDataStatus, setLocalDataStatus] = useState<"idle" | "cleared" | "failed">("idle");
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
      window.dispatchEvent(new Event("uct.solicitudes.changed"));
      setLocalDataStatus(removeProfilePhoto() ? "cleared" : "failed");
    } catch {
      setLocalDataStatus("failed");
    }
    window.requestAnimationFrame(() => clearTriggerRef.current?.focus());
  }

  return (
    <section aria-labelledby="settings-local-data" className={sectionClass}>
      <h2 id="settings-local-data" className={headingClass}>Datos de este navegador</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id="settings-clean-description" className="text-sm text-uct-text-secondary">
          Foto de perfil y solicitudes de atención guardadas en este navegador.
        </p>
        {!confirmingClear && (
          <Button
            ref={clearTriggerRef}
            type="button"
            variant="outline"
            onClick={requestConfirmation}
            aria-describedby="settings-clean-description"
            className="min-h-11"
          >
            Limpiar datos locales
          </Button>
        )}
      </div>

      {confirmingClear && (
        <div
          role="group"
          aria-labelledby="settings-confirm-clean"
          className="space-y-3 rounded-xl border border-uct-border bg-uct-bg p-3.5"
        >
          <p id="settings-confirm-clean" className="text-sm font-medium text-uct-base-text wrap-anywhere">
            ¿Eliminar la foto y las solicitudes guardadas en este navegador?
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
        hidden={localDataStatus === "idle"}
        className={cn(
          "text-xs font-medium",
          localDataStatus === "failed" ? "text-uct-danger-text" : "text-uct-success-text",
        )}
      >
        {localDataStatus === "cleared" && "Datos locales eliminados."}
        {localDataStatus === "failed" && "No pudimos eliminar todos los datos locales."}
      </p>
    </section>
  );
}

const sectionViews = {
  apariencia: AppearanceSettings,
  accesibilidad: AccessibilitySettings,
  cuenta: AccountSettings,
  "datos-locales": LocalDataSettings,
} satisfies Record<SettingsSection, React.ComponentType>;

export function SettingsView({ section }: { section: SettingsSection }) {
  const Section = sectionViews[section];

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
      <nav
        aria-label="Secciones de configuración"
        className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20"
      >
        <ul role="list" className="space-y-1.5 rounded-2xl border border-uct-border bg-uct-card p-2 shadow-xs">
          {Object.entries(settingsSections).map(([id, { title, icon: Icon }]) => {
            const isActive = id === section;
            return (
              <li key={id}>
                <Link
                  href={`/configuracion/${id}`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none",
                    isActive
                      ? "bg-uct-primary-light font-bold text-uct-navy ring-1 ring-uct-primary/25 dark:text-uct-base-text"
                      : "font-medium text-uct-text-secondary hover:bg-uct-bg hover:text-uct-base-text",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-uct-primary" />
                  <span className="truncate">{title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0 max-w-2xl space-y-4 lg:col-span-8">
        <h1 className="font-heading text-2xl font-bold tracking-tight wrap-anywhere">
          {settingsSections[section].title}
        </h1>
        <Section />
      </div>
    </div>
  );
}
