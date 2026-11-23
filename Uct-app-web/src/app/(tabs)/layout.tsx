import { AppHeader } from "@/components/app/app-header";
import { NavigationRail } from "@/components/app/navigation-rail";
import { TabBar } from "@/components/app/tab-bar";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession } from "@/features/auth/session";
import { SessionProvider } from "@/components/app/session-provider";
import Link from 'next/link';

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<p role="status" className="p-5">Comprobando tu sesión…</p>}><AuthenticatedShell>{children}</AuthenticatedShell></Suspense>;
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get('uct-session')?.value;
  if (!token) redirect('/login');
  let session;
  try { session = await readSession(`uct-session=${token}`); }
  catch {
    return <main className="mx-auto max-w-lg p-5 text-uct-base-text">
      <h1 className="font-heading text-xl font-bold">No pudimos comprobar tu sesión</h1>
      <p role="alert" className="mt-3">Comprueba tu conexión e inténtalo nuevamente.</p>
      <Link href="/login" className="mt-4 inline-flex min-h-11 items-center text-uct-primary underline">Ir al acceso UCT</Link>
    </main>;
  }
  if (!session) redirect('/login');
  return (
    <SessionProvider session={session}>
    <div className="min-h-dvh flex flex-col md:flex-row bg-uct-bg text-uct-base-text has-[.campus-surface]:h-dvh has-[.campus-surface]:overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-uct-navy focus:px-4 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-uct-accent"
      >
        Ir al contenido principal
      </a>
      <NavigationRail />
      <div className="min-w-0 min-h-0 flex-1 flex flex-col">
        <AppHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-lg md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto px-5 md:px-8 pt-5 md:pt-7 pb-[calc(7rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] md:pb-10 focus:outline-none has-[.malla-surface]:md:max-w-5xl has-[.malla-surface]:xl:max-w-7xl has-[.horarios-surface]:md:max-w-4xl has-[.horarios-surface]:xl:max-w-5xl has-[.campus-surface]:max-w-none has-[.campus-surface]:p-0 has-[.campus-surface]:flex has-[.campus-surface]:flex-col has-[.campus-surface]:min-h-0"
        >
          {children}
        </main>
      </div>
      <TabBar />
    </div>
    </SessionProvider>
  );
}
