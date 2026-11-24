"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authRequest, type PortalSession } from '@/features/auth/client';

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
    async function check() {
      if (pending) return;
      pending = true;
      try {
        const value = await authRequest('session', undefined, controller.signal);
        if (controller.signal.aborted) return;
        if (!value) { setExpired(true); router.replace('/login'); return; }
        setSession(value); setExpired(false); setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally { pending = false; }
    }
    void check();
    const onFocus = () => { void check(); };
    window.addEventListener('focus', onFocus);
    const interval = setInterval(onFocus, 60_000);
    return () => { controller.abort(); window.removeEventListener('focus', onFocus); clearInterval(interval); };
  }, [pathname, router]);

  // El servidor ya validó initialSession. Revalidar no desmonta el shell de navegación.
  if (failed || expired) return <div role={failed ? 'alert' : 'status'} className="mx-auto max-w-lg p-5 text-uct-base-text">
    <p>{failed ? 'No pudimos comprobar tu sesión.' : 'Tu sesión terminó. Abriendo el acceso UCT…'}</p>
    {failed && <button className="mt-4 min-h-11 text-uct-primary underline" onClick={() => window.location.reload()}>Reintentar</button>}
  </div>;
  return <SessionContext value={session}><div key={session.user.id}>{children}</div></SessionContext>;
}
