import type { Metadata } from "next";
import Link from "next/link";
import { MdChevronRight } from "react-icons/md";
import { settingsSections } from "@/features/perfil/settings-sections";

export const metadata: Metadata = {
  title: "Configuración | Conecta UCT",
  description: "Tema, accesibilidad y sesión de Conecta UCT",
};

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold tracking-tight wrap-anywhere">Configuración</h1>
      <nav aria-label="Secciones de configuración">
        <ul role="list" className="divide-y divide-uct-border overflow-hidden rounded-2xl border border-uct-border bg-uct-card shadow-xs">
          {Object.entries(settingsSections).map(([id, { title, summary, icon: Icon }]) => (
            <li key={id}>
              <Link
                href={`/configuracion/${id}`}
                className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0 text-uct-primary" />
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
    </div>
  );
}
