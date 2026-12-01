import {
  MdInstallMobile,
  MdNotificationsActive,
  MdPalette,
  MdPersonOutline,
} from "react-icons/md";

export const settingsGroups = [
  { id: "cuenta", title: "Cuenta", icon: MdPersonOutline },
  { id: "pantalla", title: "Pantalla y lectura", icon: MdPalette },
  { id: "notificaciones", title: "Notificaciones", icon: MdNotificationsActive },
  { id: "aplicacion", title: "Aplicación y datos", icon: MdInstallMobile },
] as const;

export type SettingsGroupId = (typeof settingsGroups)[number]["id"];

export const LEGACY_SETTINGS_REDIRECTS: Record<string, SettingsGroupId> = {
  apariencia: "pantalla",
  accesibilidad: "pantalla",
  notificaciones: "notificaciones",
  cuenta: "cuenta",
  "datos-locales": "aplicacion",
};

export function resolveLegacySettingsTarget(seccion: string): SettingsGroupId | null {
  return Object.hasOwn(LEGACY_SETTINGS_REDIRECTS, seccion)
    ? LEGACY_SETTINGS_REDIRECTS[seccion]
    : null;
}
