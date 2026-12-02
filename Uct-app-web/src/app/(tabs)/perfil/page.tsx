import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { readSession } from '@/features/auth/session';
import { PerfilView } from '@/features/perfil/perfil-view';

export const metadata: Metadata = {
  title: 'Mi Perfil | Conecta UCT',
  description: 'Ficha académica y datos personales del estudiante',
};

export default function PerfilPage() {
  return <Suspense fallback={<p role="status">Cargando perfil…</p>}><PerfilContent /></Suspense>;
}

async function PerfilContent() {
  const value = process.env.UCT_PROFILE_QR_PAYLOAD;
  const fields = value?.split(';');
  if (!value || fields?.length !== 4 || fields.some((field) => !field)) return <PerfilView />;

  await connection();
  const token = (await cookies()).get('uct-session')?.value;
  const session = token ? await readSession(`uct-session=${token}`).catch(() => null) : null;
  if (session?.user.email.toLowerCase() !== fields[0].toLowerCase()) return <PerfilView />;

  return <PerfilView configuredQr={{ ownerId: session.user.id, ownerEmail: fields[0].toLowerCase(), value }} />;
}
