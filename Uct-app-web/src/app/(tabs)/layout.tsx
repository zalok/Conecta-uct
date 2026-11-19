import { AppHeader } from "@/components/app/app-header";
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
    <div className="min-h-dvh flex flex-col bg-uct-bg text-uct-base-text">
      <AppHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-5 pt-5 pb-[calc(7rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] has-[.malla-surface]:md:max-w-5xl has-[.malla-surface]:xl:max-w-7xl has-[.horarios-surface]:md:max-w-4xl has-[.horarios-surface]:xl:max-w-5xl">
        {children}
      </main>
      <TabBar />
    </div>
    </SessionProvider>
  );
}
