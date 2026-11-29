"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authRequest, type PortalSession } from '@/features/auth/client';
import { SessionCheckError } from './session-check-error';

const SessionContext = createContext<PortalSession | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Se requiere una sesión.');
  return session;
}

export function useOptionalSession() {
  return useContext(SessionContext);
}

export function SessionProvider({ session: initialSession, children }: { session: PortalSession; children: React.ReactNode }) {
  const [session, setSession] = useState(initialSession);
  const [expired, setExpired] = useState(false);
  const [failed, setFailed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function check(isRetry = false) {
      if (pending) return;
      clearTimeout(retry);
      pending = true;
      try {
        const value = await authRequest('session', undefined, controller.signal);
        if (controller.signal.aborted) return;
        if (!value) { setExpired(true); router.replace('/login'); return; }
        setSession(value); setExpired(false); setFailed(false);
      } catch {
        if (controller.signal.aborted) return;
        if (isRetry) setFailed(true);
        else retry = setTimeout(() => { void check(true); }, 1000);
      } finally { pending = false; }
    }
    void check();
    const onFocus = () => { if (!document.hidden) void check(); };
    window.addEventListener('focus', onFocus);
    const interval = setInterval(onFocus, 60_000);
    return () => {
      controller.abort();
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
      clearTimeout(retry);
    };
  }, [pathname, router]);

  if (expired) return <p role="status" className="mx-auto max-w-lg p-5 text-uct-base-text">Tu sesión terminó. Abriendo el acceso UCT…</p>;
  if (failed) return <SessionCheckError />;
  return <SessionContext value={session}><div key={session.user.id}>{children}</div></SessionContext>;
}
