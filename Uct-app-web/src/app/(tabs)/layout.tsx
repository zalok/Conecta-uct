import { TabsShell } from "@/components/app/tabs-shell";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { readSession } from "@/features/auth/session";
import { SessionProvider } from "@/components/app/session-provider";
import { SessionCheckError } from "@/components/app/session-check-error";

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<p role="status" className="p-5">Comprobando tu sesión…</p>}><AuthenticatedShell>{children}</AuthenticatedShell></Suspense>;
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  await connection();
  const token = (await cookies()).get('uct-session')?.value;
  if (!token) redirect('/login');
  let session;
  try { session = await readSession(`uct-session=${token}`); }
  catch { return <SessionCheckError />; }
  if (!session) redirect('/login');
  return (
    <SessionProvider session={session}>
      <TabsShell>{children}</TabsShell>
    </SessionProvider>
  );
}
