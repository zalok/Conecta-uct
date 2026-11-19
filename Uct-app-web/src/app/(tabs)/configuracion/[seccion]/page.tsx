import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSettingsSection, settingsSections } from "@/features/perfil/settings-sections";
import { SettingsView } from "@/features/perfil/settings-view";

type Props = { params: Promise<{ seccion: string }> };

export function generateStaticParams() {
  return Object.keys(settingsSections).map((seccion) => ({ seccion }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seccion } = await params;
  if (!isSettingsSection(seccion)) notFound();
  return { title: `${settingsSections[seccion].title} | Configuración | Conecta UCT` };
}

export default async function SettingsSectionPage({ params }: Props) {
  const { seccion } = await params;
  if (!isSettingsSection(seccion)) notFound();
  return <SettingsView section={seccion} />;
}
