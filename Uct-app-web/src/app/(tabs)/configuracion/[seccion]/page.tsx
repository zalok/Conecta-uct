import { notFound, redirect } from "next/navigation";
import {
  LEGACY_SETTINGS_REDIRECTS,
  resolveLegacySettingsTarget,
} from "@/features/perfil/settings-sections";

type Props = { params: Promise<{ seccion: string }> };

export function generateStaticParams() {
  return Object.keys(LEGACY_SETTINGS_REDIRECTS).map((seccion) => ({ seccion }));
}

export default async function LegacySettingsSectionPage({ params }: Props) {
  const { seccion } = await params;
  const target = resolveLegacySettingsTarget(seccion);
  if (!target) notFound();
  redirect(`/configuracion#${target}`);
}
