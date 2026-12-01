import type { Metadata } from "next";
import Image from "next/image";
import { MdRefresh, MdWifiOff } from "react-icons/md";
import { OfflineSnapshotViewer } from "@/components/app/offline-snapshot-viewer";

export const metadata: Metadata = {
  title: "Sin conexión | Conecta UCT",
  description: "Conecta UCT requiere conexión a internet para consultar tus datos en vivo.",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-uct-bg px-5 py-10 text-uct-base-text">
      <section
        aria-labelledby="offline-title"
        className="w-full max-w-xl space-y-5 rounded-2xl border border-uct-border bg-uct-card p-6 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <Image
            src="/images/isotipo-uct.png"
            alt="Universidad Católica de Temuco"
            width={44}
            height={44}
            unoptimized
            className="size-11"
          />
          <div className="grid size-12 place-items-center rounded-2xl bg-uct-primary-light text-uct-primary-text dark:text-uct-on-navy-muted">
            <MdWifiOff aria-hidden="true" className="size-6" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 id="offline-title" className="font-heading text-xl font-bold tracking-tight">
            Sin conexión a internet
          </h1>
          <p className="text-sm leading-relaxed text-uct-text-secondary">
            Conecta UCT necesita conexión para actualizar tu sesión en vivo. Revisa tu red e inténtalo nuevamente.
          </p>
        </div>

        <div className="pt-1">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Reintento HTML nativo para recargar el origen sin depender de chunks JS */}
          <a
            href="/"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-uct-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-uct-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
          >
            <MdRefresh aria-hidden="true" className="size-5 shrink-0" />
            <span>Reintentar conexión</span>
          </a>
        </div>
      </section>

      <OfflineSnapshotViewer />
    </main>
  );
}
