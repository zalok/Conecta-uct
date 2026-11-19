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
      <h1 className="text-2xl font-bold tracking-tight wrap-anywhere">Configuración</h1>
      <nav aria-label="Secciones de configuración">
        <ul role="list" className="divide-y divide-uct-border rounded-xl border border-uct-border bg-uct-card">
          {Object.entries(settingsSections).map(([id, { title, summary, icon: Icon }]) => (
            <li key={id}>
              <Link href={`/configuracion/${id}`} className="flex min-h-14 items-center gap-3 rounded-xl px-4 py-3 hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary">
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block text-sm font-semibold">{title}</span>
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
