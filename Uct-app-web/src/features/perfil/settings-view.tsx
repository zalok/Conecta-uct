"use client";

import { maxTextSize, minTextSize, textSizeStep, useAccessibility } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { authRequest } from "@/features/auth/client";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { MdAdd, MdArrowBack, MdDarkMode, MdLightMode, MdLogout, MdRemove, MdSettingsBrightness } from "react-icons/md";
import { useProfile } from "./hooks/use-profile";
import { settingsSections, type SettingsSection } from "./settings-sections";

const themes = [
  { id: "light", label: "Claro", icon: MdLightMode },
  { id: "dark", label: "Oscuro", icon: MdDarkMode },
  { id: "system", label: "Sistema", icon: MdSettingsBrightness },
] as const;

const emptySubscribe = () => () => {};
const sectionClass = "space-y-3 rounded-xl border border-uct-border bg-uct-card p-4 sm:p-5";
const headingClass = "text-base font-semibold text-uct-base-text";
const textSizeFormat = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
const stepButtonClass = "size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-uct-primary aria-disabled:opacity-50";

function AppearanceSettings() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const reducedMotion = useReducedMotion();

  function changeTheme(value: string) {
    if (theme === value) return;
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

  return (
    <section className={sectionClass}>
      <fieldset disabled={!mounted} className="min-w-0">
        <legend className={cn("mb-3", headingClass)}>Tema visual</legend>
        <div className="grid grid-cols-3 rounded-xl border border-uct-border bg-uct-bg p-1">
          {themes.map(({ id, label, icon: Icon }) => {
            const selected = mounted && theme === id;

            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => changeTheme(id)}
                className={cn(
                  "relative min-h-11 min-w-0 cursor-pointer rounded-lg px-1 py-2 text-xs transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-uct-primary motion-reduce:transition-none",
                  selected ? "font-bold text-uct-base-text" : "font-medium text-uct-text-secondary hover:text-uct-base-text",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="settings-theme-indicator"
                    transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-lg border border-uct-primary/25 bg-uct-primary-light"
                  />
                )}
                <span className="relative flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

function AccessibilitySettings() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { textSize, setTextSize, underlineLinks, setUnderlineLinks } = useAccessibility();
  const [textSaveFailed, setTextSaveFailed] = useState(false);
  const [linksSaveFailed, setLinksSaveFailed] = useState(false);
  const currentTextSize = mounted ? textSize : minTextSize;
  const displayedTextSize = textSizeFormat.format(currentTextSize);

  function changeTextSize(value: number) {
    if (value < minTextSize || value > maxTextSize) return;
    setTextSaveFailed(!setTextSize(value));
  }

  return (
    <>
      <section aria-labelledby="settings-text-size-label" className={sectionClass}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="settings-text-size-label" className={headingClass}>
            <label htmlFor="settings-text-size">Tamaño del texto</label>
          </h2>
          <output htmlFor="settings-text-size" className="text-sm font-semibold tabular-nums">{displayedTextSize} %</output>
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
        {textSaveFailed && <p role="status" className="text-xs text-uct-danger-text">El cambio se aplicó, pero el navegador no pudo guardarlo.</p>}
      </section>
      <section aria-labelledby="settings-links-label" className={sectionClass}>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
          <span>
            <span id="settings-links-label" className={cn("block", headingClass)}>Subrayar enlaces</span>
            <span id="settings-links-description" className="block text-xs text-uct-text-secondary">
              Distingue los enlaces del resto del contenido.
            </span>
          </span>
          <input
            type="checkbox"
            aria-labelledby="settings-links-label"
            aria-describedby="settings-links-description"
            checked={mounted && underlineLinks}
            disabled={!mounted}
            onChange={(event) => setLinksSaveFailed(!setUnderlineLinks(event.currentTarget.checked))}
            className="size-6 shrink-0 cursor-pointer accent-uct-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
          />
        </label>
        {linksSaveFailed && <p role="status" className="text-xs text-uct-danger-text">El cambio se aplicó, pero el navegador no pudo guardarlo.</p>}
      </section>
    </>
  );
}

function AccountSettings() {
  const [logoutStatus, setLogoutStatus] = useState<"idle" | "pending" | "failed">("idle");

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
      <h2 id="settings-account" className={headingClass}>Sesión</h2>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">
          Ver datos de sesión
        </Link>
        <Button
          type="button"
          variant="outline"
          disabled={logoutStatus === "pending"}
          onClick={logout}
          className="min-h-11 text-uct-danger-text hover:text-uct-danger-text"
        >
          <MdLogout aria-hidden="true" />
          {logoutStatus === "pending" ? "Cerrando sesión…" : "Cerrar sesión"}
        </Button>
      </div>
      {logoutStatus === "failed" && <p role="alert" className="text-sm text-uct-danger-text">No pudimos cerrar tu sesión. Inténtalo nuevamente.</p>}
    </section>
  );
}

function LocalDataSettings() {
  const { removeProfilePhoto } = useProfile();
  const [localDataStatus, setLocalDataStatus] = useState<"idle" | "cleared" | "failed">("idle");

  function clearLocalData() {
    try {
      localStorage.removeItem("uct.solicitudes.v1");
      window.dispatchEvent(new Event("uct.solicitudes.changed"));
      setLocalDataStatus(removeProfilePhoto() ? "cleared" : "failed");
    } catch {
      setLocalDataStatus("failed");
    }
  }

  return (
    <section aria-labelledby="settings-local-data" className={sectionClass}>
      <h2 id="settings-local-data" className={headingClass}>Datos de este navegador</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id="settings-clean-description" className="text-sm text-uct-text-secondary">Foto y solicitudes de atención en este navegador.</p>
        <Button type="button" variant="outline" onClick={clearLocalData} aria-describedby="settings-clean-description" className="min-h-11">
          Limpiar
        </Button>
      </div>
      <p role="status" hidden={localDataStatus === "idle"} className={cn("text-xs", localDataStatus === "failed" ? "text-uct-danger-text" : "text-uct-success-text")}>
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
    <div className="space-y-4">
      <Link href="/configuracion" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-uct-text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">
        <MdArrowBack aria-hidden="true" className="size-5 shrink-0" />
        Configuración
      </Link>
      <h1 className="text-2xl font-bold tracking-tight wrap-anywhere">{settingsSections[section].title}</h1>
      <Section />
    </div>
  );
}
