"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MdWifiOff } from "react-icons/md";
import {
  authRequest,
  AuthRequestError,
  type PortalSession,
} from "@/features/auth/client";
import {
  clearOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/lib/offline-snapshot";
import { clearAppointmentsStore } from "@/hooks/use-appointments";
import { isOfflineSessionError } from "@/lib/pwa";
import { NotificationMonitor } from "./notification-monitor";
import { SessionCheckError } from "./session-check-error";

const SessionContext = createContext<PortalSession | null>(null);
const OfflineBannerContext = createContext<{
  offline: boolean;
  retrying: boolean;
  retry: () => void;
}>({
  offline: false,
  retrying: false,
  retry: () => {},
});

export function OfflineStatusBanner() {
  const { offline, retrying, retry } = useContext(OfflineBannerContext);
  if (!offline) return null;

  return (
    <div className="border-b border-uct-border bg-uct-primary-light px-4 py-1.5 text-uct-base-text">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-sm">
        <span className="inline-flex items-center gap-2 font-medium">
          <MdWifiOff
            aria-hidden="true"
            className="size-4 shrink-0 text-uct-primary-text dark:text-uct-on-navy-muted"
          />
          <span>Sin conexión — datos de hoy</span>
        </span>
        <button
          type="button"
          onClick={retry}
          disabled={retrying}
          aria-busy={retrying}
          className="inline-flex min-h-11 items-center rounded-lg border border-uct-border bg-uct-card px-3 text-sm font-semibold text-uct-base-text transition-colors hover:bg-uct-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary disabled:opacity-60 motion-reduce:transition-none cursor-pointer"
        >
          {retrying ? "Comprobando…" : "Reintentar"}
        </button>
      </div>
    </div>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("Se requiere una sesión.");
  return session;
}

export function useOptionalSession() {
  return useContext(SessionContext);
}

export function SessionProvider({
  session: initialSession,
  children,
}: {
  session: PortalSession;
  children: React.ReactNode;
}) {
  const [session, setSession] = useState(initialSession);
  const [expired, setExpired] = useState(false);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const recheckRef = useRef<(() => void) | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    saveOfflineSnapshot(session);
  }, [session]);

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    async function check(isRetry = false) {
      if (pending) return;
      clearTimeout(retry);
      pending = true;
      try {
        const value = await authRequest("session", undefined, controller.signal);
        if (controller.signal.aborted) return;
        if (!value) {
          clearOfflineSnapshot();
          clearAppointmentsStore();
          setExpired(true);
          router.replace("/login");
          return;
        }
        setSession(value);
        setExpired(false);
        setFailed(false);
        setOffline(false);
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (
          cause instanceof AuthRequestError &&
          (cause.status === 401 || cause.status === 403)
        ) {
          clearOfflineSnapshot();
          clearAppointmentsStore();
          setExpired(true);
          router.replace("/login");
          return;
        }

        const isOnline =
          typeof navigator === "undefined" ? true : navigator.onLine;
        if (isOfflineSessionError(cause, isOnline)) {
          setOffline(true);
          setFailed(false);
          return;
        }

        if (isRetry) setFailed(true);
        else
          retry = setTimeout(() => {
            void check(true);
          }, 1000);
      } finally {
        pending = false;
        if (!controller.signal.aborted) {
          setRetrying(false);
        }
      }
    }

    recheckRef.current = () => {
      void check(false);
    };
    void check();

    const onFocus = () => {
      if (!document.hidden) void check();
    };
    const onOnline = () => {
      void check(false);
    };
    const onOffline = () => {
      setOffline(true);
      setFailed(false);
    };

    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const interval = setInterval(onFocus, 60_000);

    return () => {
      recheckRef.current = null;
      controller.abort();
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(interval);
      clearTimeout(retry);
    };
  }, [pathname, router]);

  if (expired) {
    return (
      <p role="status" className="mx-auto max-w-lg p-5 text-uct-base-text">
        Tu sesión terminó. Abriendo el acceso UCT…
      </p>
    );
  }
  if (failed) return <SessionCheckError />;

  function retryOfflineCheck() {
    setRetrying(true);
    recheckRef.current?.();
  }

  return (
    <SessionContext value={session}>
      <OfflineBannerContext value={{ offline, retrying, retry: retryOfflineCheck }}>
        <div key={session.user.id}>
          <p role="status" aria-live="polite" className="sr-only">
            {offline ? "Sin conexión. Mostrando datos de hoy." : ""}
          </p>
          <NotificationMonitor />
          {children}
        </div>
      </OfflineBannerContext>
    </SessionContext>
  );
}
