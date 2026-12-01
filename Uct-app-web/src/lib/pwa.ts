import { useSyncExternalStore } from "react";
import { AuthRequestError } from "@/features/auth/client";

export const PWA_CACHE_NAME = "uct-pwa-v2";

export type PwaInstallMode = "installed" | "prompt" | "ios" | "manual";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface PwaInstallSnapshot {
  isStandalone: boolean;
  canPrompt: boolean;
  isIos: boolean;
  installing: boolean;
}

const BYPASSED_EXACT_PATHS = new Set(["/api", "/sw.js", "/manifest.webmanifest"]);
const STATIC_CACHE_PREFIXES = [
  "/pwa/",
  "/icons/",
  "/images/",
  "/campus/",
  "/_next/static/",
];
const OFFLINE_STATIC_ASSET_PATTERN =
  /\/_next\/static\/[^"'\s<>]+\.(?:js|css)/g;

/**
 * Extrae rutas estáticas same-origin referenciadas en el HTML de /offline para precarga.
 */
export function extractOfflineStaticAssets(html: string): string[] {
  const matches = html.match(OFFLINE_STATIC_ASSET_PATTERN) ?? [];
  return [...new Set(matches)];
}

/**
 * Distingue un corte de red/offline frente a una sesión expirada o error real del servidor estando online.
 */
export function isOfflineSessionError(
  error: unknown,
  isOnline = true,
): boolean {
  if (
    error instanceof AuthRequestError &&
    (error.status === 401 || error.status === 403)
  ) {
    return false;
  }
  if (!isOnline) return true;
  if (error instanceof AuthRequestError) return false;
  return error instanceof TypeError;
}

/**
 * Rutas que nunca deben pasar por caché del Service Worker (API, sesión, SW y manifest).
 */
export function isBypassedPwaPath(pathname: string): boolean {
  return (
    BYPASSED_EXACT_PATHS.has(pathname) ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/webpack-hmr")
  );
}

/**
 * Activos estáticos propios seguros para estrategia Stale-While-Revalidate.
 */
export function isStaticCacheablePath(pathname: string): boolean {
  if (isBypassedPwaPath(pathname)) return false;
  return STATIC_CACHE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Detecta iPhone, iPad o iPadOS (incluyendo UA de escritorio con pantalla táctil).
 */
export function isIosUserAgent(userAgent: string, maxTouchPoints = 0): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
  return /\bMacintosh\b/i.test(userAgent) && maxTouchPoints > 1;
}

/**
 * Determina el flujo de instalación disponible en el dispositivo actual.
 */
export function resolveInstallMode(input: {
  isStandalone: boolean;
  canPrompt: boolean;
  isIos: boolean;
}): PwaInstallMode {
  if (input.isStandalone) return "installed";
  if (input.canPrompt) return "prompt";
  if (input.isIos) return "ios";
  return "manual";
}

const SERVER_SNAPSHOT: PwaInstallSnapshot = {
  isStandalone: false,
  canPrompt: false,
  isIos: false,
  installing: false,
};

let currentSnapshot: PwaInstallSnapshot = SERVER_SNAPSHOT;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();

type PwaWindow = Window & { __uctDeferredPrompt?: BeforeInstallPromptEvent | null };

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneQuery =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  const navigatorStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  return standaloneQuery || navigatorStandalone;
}

function detectIosClient(): boolean {
  if (typeof window === "undefined") return false;
  if ("MSStream" in window) return false;
  return isIosUserAgent(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}

function updateSnapshot(patch?: Partial<PwaInstallSnapshot>) {
  const next: PwaInstallSnapshot = {
    isStandalone: patch?.isStandalone ?? detectStandalone(),
    canPrompt: patch?.canPrompt ?? Boolean(deferredPrompt),
    isIos: patch?.isIos ?? detectIosClient(),
    installing: patch?.installing ?? currentSnapshot.installing,
  };

  if (
    next.isStandalone === currentSnapshot.isStandalone &&
    next.canPrompt === currentSnapshot.canPrompt &&
    next.isIos === currentSnapshot.isIos &&
    next.installing === currentSnapshot.installing
  ) {
    return;
  }

  currentSnapshot = next;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Registra escuchas globales de instalación PWA (antes de `beforeinstallprompt`) de forma idempotente.
 */
export function initPwaInstallListeners(): () => void {
  if (typeof window === "undefined") return () => {};
  const pwaWindow = window as PwaWindow;
  if (pwaWindow.__uctDeferredPrompt && !deferredPrompt) {
    deferredPrompt = pwaWindow.__uctDeferredPrompt;
    pwaWindow.__uctDeferredPrompt = null;
  }
  updateSnapshot();
  if (initialized) return () => {};
  initialized = true;

  const handleBeforeInstallPrompt = (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    pwaWindow.__uctDeferredPrompt = null;
    updateSnapshot({ canPrompt: true });
  };

  const handleAppInstalled = () => {
    deferredPrompt = null;
    pwaWindow.__uctDeferredPrompt = null;
    updateSnapshot({ isStandalone: true, canPrompt: false, installing: false });
  };

  const handleDisplayModeChange = () => {
    updateSnapshot();
  };

  window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  window.addEventListener("appinstalled", handleAppInstalled);
  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: standalone)")
      : null;
  media?.addEventListener("change", handleDisplayModeChange);

  return () => {
    window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.removeEventListener("appinstalled", handleAppInstalled);
    media?.removeEventListener("change", handleDisplayModeChange);
    initialized = false;
  };
}

function subscribePwaInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getPwaInstallSnapshot(): PwaInstallSnapshot {
  return currentSnapshot;
}

function getServerPwaInstallSnapshot(): PwaInstallSnapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Dispara el diálogo nativo de instalación cuando el navegador lo ofrece.
 */
export async function triggerPwaInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferredPrompt || currentSnapshot.installing) return "unavailable";

  const promptEvent = deferredPrompt;
  updateSnapshot({ installing: true });

  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredPrompt = null;
    (window as PwaWindow).__uctDeferredPrompt = null;
    updateSnapshot({
      installing: false,
      canPrompt: false,
      isStandalone: choice.outcome === "accepted" ? true : detectStandalone(),
    });
    return choice.outcome;
  } catch {
    updateSnapshot({ installing: false, canPrompt: Boolean(deferredPrompt) });
    return "unavailable";
  }
}

/**
 * Hook reactivo con el estado de instalación PWA del dispositivo actual.
 */
export function usePwaInstall() {
  const snapshot = useSyncExternalStore(
    subscribePwaInstall,
    getPwaInstallSnapshot,
    getServerPwaInstallSnapshot,
  );

  return {
    mode: resolveInstallMode(snapshot),
    installing: snapshot.installing,
    promptInstall: triggerPwaInstall,
  };
}
