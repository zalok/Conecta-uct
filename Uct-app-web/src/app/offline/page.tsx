import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MdWifiOff } from "react-icons/md";
import { OfflineRetryButton } from "@/components/app/offline-retry-button";

export const metadata: Metadata = {
  title: "Sin conexión | Conecta UCT",
  description: "Conecta UCT requiere conexión a internet para consultar tus datos.",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-uct-bg px-5 py-10 text-uct-base-text">
      <section
        aria-labelledby="offline-title"
        className="w-full max-w-md space-y-5 rounded-2xl border border-uct-border bg-uct-card p-6 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <Image
            src="/images/isotipo-uct.png"
            alt="Universidad Católica de Temuco"
            width={44}
            height={44}
            className="size-11"
          />
          <div className="grid size-12 place-items-center rounded-2xl bg-uct-primary-light text-uct-primary">
            <MdWifiOff aria-hidden="true" className="size-6" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 id="offline-title" className="font-heading text-xl font-bold tracking-tight">
            Sin conexión a internet
          </h1>
          <p className="text-sm leading-relaxed text-uct-text-secondary">
            Conecta UCT necesita conexión para consultar tu sesión y datos académicos. Revisa tu red e inténtalo nuevamente.
          </p>
        </div>

        <div className="space-y-2 pt-1">
          <OfflineRetryButton />
          <Link
            href="/"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-uct-border bg-uct-bg px-5 text-sm font-semibold text-uct-base-text transition-colors hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
          >
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}
