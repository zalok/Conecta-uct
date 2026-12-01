import type { Metadata } from "next";
import Link from "next/link";
import { MdChevronRight } from "react-icons/md";
import { PwaInstallCard } from "@/features/perfil/components/pwa-install-card";
import { settingsSections } from "@/features/perfil/settings-sections";

export const metadata: Metadata = {
  title: "Configuración | Conecta UCT",
  description: "Tema, accesibilidad y sesión de Conecta UCT",
};

export default function SettingsPage() {
  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <h1 className="font-heading text-2xl font-bold tracking-tight wrap-anywhere">Configuración</h1>
      <nav aria-label="Secciones de configuración">
        <ul role="list" className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          {Object.entries(settingsSections).map(([id, { title, summary, icon: Icon }]) => (
            <li key={id}>
              <Link
                href={`/configuracion/${id}`}
                className="flex min-h-16 h-full items-center gap-3.5 rounded-2xl border border-uct-border bg-uct-card p-4 transition-colors hover:border-uct-primary/40 hover:bg-uct-primary-light/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block text-sm font-semibold text-uct-base-text">{title}</span>
                  <span className="block text-xs text-uct-text-secondary">{summary}</span>
                </span>
                <MdChevronRight aria-hidden="true" className="size-5 shrink-0 text-uct-text-secondary" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <PwaInstallCard />
    </div>
  );
}
