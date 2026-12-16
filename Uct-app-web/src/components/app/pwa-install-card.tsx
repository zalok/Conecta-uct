"use client";

import { useId, useState } from "react";
import {
  MdAddBox,
  MdCheckCircle,
  MdDownload,
  MdInstallMobile,
  MdIosShare,
} from "react-icons/md";
import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/lib/pwa";
import { cn } from "@/lib/utils";

export function PwaInstallCard({ embedded = false }: { embedded?: boolean }) {
  const { mode, installing, promptInstall } = usePwaInstall();
  const [statusMessage, setStatusMessage] = useState("");
  const headingId = useId();
  const Heading = embedded ? "h3" : "h2";

  async function handleInstall() {
    setStatusMessage("");
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      setStatusMessage("Instalación iniciada.");
    } else if (outcome === "dismissed") {
      setStatusMessage("Instalación cancelada.");
    } else {
      setStatusMessage("Intenta instalar la aplicación desde el menú del navegador.");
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
            <Heading
              id={headingId}
              className="text-sm font-semibold text-uct-base-text"
            >
              Instalar aplicación
            </Heading>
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
          <Button
            type="button"
            variant={embedded ? "default" : "outline"}
            size="lg"
            onClick={handleInstall}
            disabled={installing}
            aria-busy={installing}
            className={cn(
              "max-w-full cursor-pointer rounded-xl py-2 text-center whitespace-normal",
              embedded && "bg-uct-primary text-white",
            )}
          >
            <MdDownload aria-hidden="true" className="size-5" />
            {installing ? "Instalando…" : "Instalar"}
          </Button>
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

      <p role="status" className={mode === "prompt" && statusMessage ? "text-sm text-uct-text-secondary" : "sr-only"}>
        {statusMessage}
      </p>
    </div>
  );

  if (embedded) return content;

  return (
    <section
      aria-labelledby={headingId}
      className="mt-6 border-t border-uct-border pt-5"
    >
      {content}
    </section>
  );
}
