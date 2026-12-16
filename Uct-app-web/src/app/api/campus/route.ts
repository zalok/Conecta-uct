import { connection, NextResponse } from 'next/server';
import { authProxyConfig, fetchBackend } from '@/features/auth/server';

export async function GET() {
  await connection();
  try {
    const config = authProxyConfig();
    if (!config) throw new Error('Backend sin configurar');
    const res = await fetchBackend(config, '/api/campus', {
      headers: {
        Accept: 'application/json',
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: 'No se pudo obtener información del campus desde el servidor.' },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Servicio de campus no disponible temporalmente.' },
      { status: 503 }
    );
  }
}
