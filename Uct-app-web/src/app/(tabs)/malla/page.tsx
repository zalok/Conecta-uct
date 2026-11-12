import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { authProxyConfig, proxyAuth } from '@/features/auth/server';
import { mapPrerequisites } from '@/features/malla/malla-prerequisites';
import { MallaView } from '@/features/malla/malla-view';

export default function MallaPage() {
  return <Suspense fallback={<p role="status">Cargando la malla…</p>}><MallaContent /></Suspense>;
}

async function MallaContent() {
  const token = (await cookies()).get('uct-session')?.value;
  const config = authProxyConfig();
  let requirements = null;
  if (token && config) {
    try {
      const response = await proxyAuth(new Request(`${config.frontend}/api/auth/malla`, {
        headers: { cookie: `uct-session=${token}` },
      }));
      if (response.ok) requirements = mapPrerequisites(await response.json());
    } catch {
      // La malla puede mostrar el catálogo de demostración si falla la consulta.
    }
  }
  return <MallaView requirements={requirements} />;
}
