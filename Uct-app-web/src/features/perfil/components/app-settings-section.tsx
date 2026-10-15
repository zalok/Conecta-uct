"use client";

import { useTheme } from 'next-themes';
import { useSyncExternalStore, useState } from 'react';
import { MdLightMode, MdDarkMode, MdSettingsBrightness, MdRestartAlt, MdCheck } from 'react-icons/md';

export function AppSettingsSection() {
  const { theme, setTheme } = useTheme();
  const [clearedNotice, setClearedNotice] = useState(false);

  // Evitar error de hidratación con ThemeProvider
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const handleClearLocalData = () => {
    try {
      localStorage.removeItem('uct.solicitudes.v1');
      localStorage.removeItem('uct.user.photo.v1');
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

      {/* Selector de Tema */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-uct-text-secondary block">
          Tema Visual
        </label>

        <div className="grid grid-cols-3 p-1 rounded-xl bg-uct-bg border border-uct-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              theme === 'light'
                ? 'bg-uct-card text-uct-primary shadow-xs font-bold'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdLightMode className="size-4" />
            <span>Claro</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              theme === 'dark'
                ? 'bg-uct-card text-uct-primary shadow-xs font-bold'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdDarkMode className="size-4" />
            <span>Oscuro</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('system')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              theme === 'system'
                ? 'bg-uct-card text-uct-primary shadow-xs font-bold'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdSettingsBrightness className="size-4" />
            <span>Sistema</span>
          </button>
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
            className="px-3 py-1.5 rounded-lg border border-uct-border text-uct-text-secondary hover:text-red-600 hover:border-red-500/30 transition-colors font-semibold flex items-center gap-1"
          >
            <MdRestartAlt className="size-4" />
            <span>Limpiar</span>
          </button>
        )}
      </div>
    </div>
  );
}
