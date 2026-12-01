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

export function PwaInstallCard() {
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

  return (
    <section
      aria-labelledby="pwa-install-heading"
      className="space-y-3 rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5"
    >
      <div className="flex items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-primary">
          <MdInstallMobile aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 id="pwa-install-heading" className="font-heading text-base font-semibold text-uct-base-text">
            Instalar aplicación
          </h2>
          <p className="text-xs text-uct-text-secondary">
            Accede a Conecta UCT desde la pantalla de inicio.
          </p>
        </div>
      </div>

      {mode === "installed" && (
        <p className="flex items-center gap-2 text-xs font-semibold text-uct-success-text">
          <MdCheckCircle aria-hidden="true" className="size-4 shrink-0" />
          <span>Conecta UCT ya está instalada en este dispositivo.</span>
        </p>
      )}

      {mode === "prompt" && (
        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          aria-busy={installing}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-uct-primary px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer"
        >
          <MdDownload aria-hidden="true" className="size-5 shrink-0" />
          <span>{installing ? "Instalando…" : "Instalar Conecta UCT"}</span>
        </button>
      )}

      {mode === "ios" && (
        <ol className="space-y-1.5 rounded-xl bg-uct-bg p-3 text-xs text-uct-text-secondary">
          <li className="flex items-center gap-2">
            <MdIosShare aria-hidden="true" className="size-4 shrink-0 text-uct-primary" />
            <span>
              1. Toca el botón <strong className="font-semibold text-uct-base-text">Compartir</strong> en Safari.
            </span>
          </li>
          <li className="flex items-center gap-2">
            <MdAddBox aria-hidden="true" className="size-4 shrink-0 text-uct-primary" />
            <span>
              2. Selecciona <strong className="font-semibold text-uct-base-text">Agregar a inicio</strong> y confirma.
            </span>
          </li>
        </ol>
      )}

      {mode === "manual" && (
        <p className="text-xs leading-relaxed text-uct-text-secondary">
          Desde el menú de tu navegador puedes elegir «Instalar aplicación» o «Agregar a inicio».
        </p>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </section>
  );
}
