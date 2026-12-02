import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { authProxyConfig, proxyAuth } from '@/features/auth/server';
import { mapCurriculum, type MallaData, type MallaResponse } from '@/features/malla/malla-data';
import { MallaView } from '@/features/malla/malla-view';

export const metadata: Metadata = {
  title: 'Mi malla · Conecta UCT',
  description: 'Malla curricular interactiva, avance académico y prerrequisitos.',
};

export default async function MallaPage() {
  const token = (await cookies()).get('uct-session')?.value;
  const config = authProxyConfig();
  let planner: MallaData | undefined;
  let unavailable = false;
  if (token && config) {
    try {
      const response = await proxyAuth(new Request(`${config.frontend}/api/auth/malla`, {
        headers: { cookie: `uct-session=${token}` },
      }));
      if (response.ok) {
        const data: MallaResponse | null = await response.json();
        unavailable = data === null;
        if (data) planner = mapCurriculum(data);
      }
    } catch {
      // La vista muestra el mismo aviso si la consulta o la respuesta falla.
    }
  }
  if (planner) return <MallaView planner={planner} />;
  return <section className="space-y-2">
    <h1 className="font-heading text-2xl font-bold">Mi malla</h1>
    <p data-tour="malla-status" role="status" className="text-sm text-uct-text-secondary">{unavailable
      ? 'Aún no hay una malla disponible para tu carrera y plan.'
      : 'No pudimos cargar la malla. Vuelve a intentarlo en unos minutos.'}</p>
  </section>;
}
