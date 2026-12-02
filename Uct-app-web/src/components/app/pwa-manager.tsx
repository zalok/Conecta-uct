"use client";

import { useEffect, useRef, useState } from "react";
import { initPwaInstallListeners } from "@/lib/pwa";

export function PwaManager() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const userRequestedUpdate = useRef(false);
  const reloading = useRef(false);

  useEffect(() => {
    const cleanupInstall = initPwaInstallListeners();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return cleanupInstall;
    }

    let cancelled = false;
    let registrationRef: ServiceWorkerRegistration | undefined;
    let trackedWorker: ServiceWorker | null = null;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const handleStateChange = () => {
      if (
        !cancelled &&
        trackedWorker?.state === "installed" &&
        navigator.serviceWorker.controller
      ) {
        setWaitingWorker(trackedWorker);
      }
    };

    const handleUpdateFound = () => {
      if (!registrationRef?.installing) return;
      trackedWorker?.removeEventListener("statechange", handleStateChange);
      trackedWorker = registrationRef.installing;
      trackedWorker.addEventListener("statechange", handleStateChange);
    };

    const handleControllerChange = () => {
      if (!hadController || !userRequestedUpdate.current || reloading.current) return;
      reloading.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (cancelled) return;
        registrationRef = registration;
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(registration.waiting);
        }
        registration.addEventListener("updatefound", handleUpdateFound);
      })
      .catch(() => {
        // El navegador puede bloquear el Service Worker en contextos no seguros o navegación privada.
      });

    return () => {
      cancelled = true;
      cleanupInstall();
      trackedWorker?.removeEventListener("statechange", handleStateChange);
      registrationRef?.removeEventListener("updatefound", handleUpdateFound);
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  function applyUpdate() {
    if (!waitingWorker) return;
    userRequestedUpdate.current = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  }

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        {waitingWorker ? "Hay una nueva versión de Conecta UCT disponible." : ""}
      </p>
      {waitingWorker && (
        <div
          role="region"
          aria-label="Actualización disponible"
          className="fixed right-4 bottom-24 left-4 z-50 mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-uct-accent bg-uct-navy p-4 text-white md:bottom-6 md:left-auto"
        >
          <p className="text-sm font-medium leading-snug">
            Hay una nueva versión de Conecta UCT disponible.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setWaitingWorker(null)}
              className="min-h-11 rounded-xl border border-white/25 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none cursor-pointer"
            >
              Más tarde
            </button>
            <button
              type="button"
              onClick={applyUpdate}
              className="min-h-11 rounded-xl bg-uct-accent px-4 text-xs font-bold text-uct-navy transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none cursor-pointer"
            >
              Actualizar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
