"use client";

import { useState } from "react";
import {
  MdAddBox,
  MdCheckCircle,
  MdDownload,
  MdInstallMobile,
  MdIosShare,
} from "react-icons/md";
import { usePwaInstall } from "@/lib/pwa";

export function PwaInstallCard({ embedded = false }: { embedded?: boolean }) {
  const { mode, installing, promptInstall } = usePwaInstall();
  const [statusMessage, setStatusMessage] = useState("");

  async function handleInstall() {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      setStatusMessage("Instalación iniciada.");
    } else if (outcome === "dismissed") {
      setStatusMessage("Instalación cancelada. Puedes volver a intentarlo más tarde.");
    }
  }

  const content = (
    <div className={embedded ? "space-y-3 p-4 sm:p-5" : "space-y-3"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-primary-text">
            <MdInstallMobile aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3
              id="pwa-install-heading"
              className="text-sm font-semibold text-uct-base-text"
            >
              Instalar aplicación
            </h3>
            <p className="text-xs text-uct-text-secondary">
              Accede a Conecta UCT desde tu pantalla de inicio.
            </p>
          </div>
        </div>

        {mode === "installed" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-uct-primary-light px-3 py-1 text-xs font-semibold text-uct-success-text">
            <MdCheckCircle aria-hidden="true" className="size-4 shrink-0" />
            <span>Instalada</span>
          </span>
        )}

        {mode === "prompt" && (
          <button
            type="button"
            onClick={handleInstall}
            disabled={installing}
            aria-busy={installing}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-uct-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-uct-primary-hover disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none"
          >
            <MdDownload aria-hidden="true" className="size-5 shrink-0" />
            <span>{installing ? "Instalando…" : "Instalar"}</span>
          </button>
        )}
      </div>

      {mode === "ios" && (
        <ol className="list-decimal space-y-1.5 pl-4 text-xs text-uct-text-secondary">
          <li>
            <span className="inline-flex items-center gap-1.5 align-middle">
              <MdIosShare aria-hidden="true" className="size-4 shrink-0 text-uct-primary-text" />
              <span>
                Toca <strong className="font-semibold text-uct-base-text">Compartir</strong> en Safari.
              </span>
            </span>
          </li>
          <li>
            <span className="inline-flex items-center gap-1.5 align-middle">
              <MdAddBox aria-hidden="true" className="size-4 shrink-0 text-uct-primary-text" />
              <span>
                Elige <strong className="font-semibold text-uct-base-text">Agregar a inicio</strong>.
              </span>
            </span>
          </li>
        </ol>
      )}

      {mode === "manual" && (
        <p className="text-xs leading-relaxed text-uct-text-secondary">
          Usa el menú de tu navegador y elige «Instalar aplicación» o «Agregar a inicio».
        </p>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </div>
  );

  if (embedded) return content;

  return (
    <section
      aria-labelledby="pwa-install-heading"
      className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5"
    >
      {content}
    </section>
  );
}
