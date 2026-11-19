import { MdAccessibilityNew, MdFolderOpen, MdPersonOutline, MdPalette } from "react-icons/md";

export const settingsSections = {
  apariencia: { title: "Apariencia", summary: "Tema claro, oscuro o del sistema", icon: MdPalette },
  accesibilidad: { title: "Accesibilidad", summary: "Tamaño del texto y enlaces subrayados", icon: MdAccessibilityNew },
  cuenta: { title: "Cuenta", summary: "Datos de sesión y cierre de sesión", icon: MdPersonOutline },
  "datos-locales": { title: "Datos locales", summary: "Foto y solicitudes guardadas en este navegador", icon: MdFolderOpen },
} as const;

export type SettingsSection = keyof typeof settingsSections;

export function isSettingsSection(value: string): value is SettingsSection {
  return Object.hasOwn(settingsSections, value);
}
