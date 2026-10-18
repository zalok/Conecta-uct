import { validSession } from './client';
import { authProxyConfig, proxyAuth } from './server';

export async function readSession(cookie: string) {
  const config = authProxyConfig();
  if (!config) throw new Error('No se pudo comprobar la sesión.');
  const response = await proxyAuth(new Request(`${config.frontend}/api/auth/session`, { headers: { cookie } }));
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('No se pudo comprobar la sesión.');
  const session: unknown = await response.json();
  if (!validSession(session)) throw new Error('Respuesta de sesión inválida.');
  return session;
}
