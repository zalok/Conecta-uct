"use client";

import { useTheme } from 'next-themes';
import { useSyncExternalStore, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MdLightMode, MdDarkMode, MdSettingsBrightness, MdRestartAlt, MdCheck } from 'react-icons/md';
import { cn } from '@/lib/utils';

const THEME_OPTIONS = [
  { id: 'light', label: 'Claro', icon: MdLightMode },
  { id: 'dark', label: 'Oscuro', icon: MdDarkMode },
  { id: 'system', label: 'Sistema', icon: MdSettingsBrightness },
] as const;

export function AppSettingsSection({ onClearPhoto }: { onClearPhoto: () => void }) {
  const reducedMotion = useReducedMotion();
  const { theme, setTheme } = useTheme();
  const [clearedNotice, setClearedNotice] = useState(false);

  // Evitar error de hidratación con ThemeProvider
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const handleThemeChange = (newTheme: string) => {
    if (theme === newTheme) return;
    if (reducedMotion) {
      setTheme(newTheme);
      return;
    }

    if (typeof window === 'undefined') {
      setTheme(newTheme);
      return;
    }

    const doc = document as unknown as {
      startViewTransition?: (cb: () => void) => void;
      documentElement: HTMLElement;
    };

    if (typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(() => {
        setTheme(newTheme);
      });
      return;
    }

    // Fallback con clase de transición temporal
    doc.documentElement.classList.add('theme-transitioning');
    setTheme(newTheme);
    setTimeout(() => {
      doc.documentElement.classList.remove('theme-transitioning');
    }, 300);
  };

  const handleClearLocalData = () => {
    try {
      localStorage.removeItem('uct.solicitudes.v1');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('uct.solicitudes.changed'));
      }
      onClearPhoto();
      setClearedNotice(true);
      setTimeout(() => setClearedNotice(false), 3000);
    } catch {
      // Ignorar fallback
    }
  };

  if (!isMounted) {
    return (
      <div className="p-5 rounded-3xl bg-uct-card border border-uct-border shadow-xs animate-pulse h-32" />
    );
  }

  return (
    <div className="p-5 rounded-3xl bg-uct-card border border-uct-border shadow-xs space-y-4">
      <h3 className="text-xs font-bold font-heading text-uct-base-text uppercase tracking-wider">
        Preferencias de la Aplicación
      </h3>

      {/* Selector de Tema con Transición Suave */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-uct-text-secondary block">
          Tema Visual
        </label>

        <div className="grid grid-cols-3 p-1 rounded-xl bg-uct-bg border border-uct-border text-xs font-semibold relative">
          {THEME_OPTIONS.map((opt) => {
            const isActive = theme === opt.id;
            const Icon = opt.icon;

            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleThemeChange(opt.id)}
                className={cn(
                  "relative min-h-11 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer select-none",
                  isActive
                    ? "text-uct-primary font-bold"
                    : "text-uct-text-secondary hover:text-uct-base-text"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="theme-active-indicator"
                    className="absolute inset-0 bg-uct-card rounded-lg shadow-xs border border-uct-border z-0"
                    transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-1.5">
                  <Icon className="size-4" />
                  <span>{opt.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Limpieza de simulaciones y datos locales */}
      <div className="pt-3 border-t border-uct-border flex items-center justify-between text-xs">
        <div>
          <span className="font-semibold text-uct-base-text block">Datos Locales</span>
          <span className="text-uct-text-muted text-xs block">
            Citas simuladas y foto personalizada en este navegador
          </span>
        </div>

        {clearedNotice ? (
          <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
            <MdCheck className="size-4" />
            <span>Restablecido</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleClearLocalData}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-uct-border text-uct-text-secondary hover:text-red-600 hover:border-red-500/30 transition-colors font-semibold flex items-center gap-1"
          >
            <MdRestartAlt className="size-4" />
            <span>Limpiar</span>
          </button>
        )}
      </div>
    </div>
  );
}
