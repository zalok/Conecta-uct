import type { Metadata } from "next";
import { SettingsPageContent } from "@/features/perfil/settings-view";

export const metadata: Metadata = {
  title: "Configuración | Conecta UCT",
  description: "Cuenta, pantalla, notificaciones, aplicación y datos locales de Conecta UCT",
};

export default function SettingsPage() {
  return <SettingsPageContent />;
}
