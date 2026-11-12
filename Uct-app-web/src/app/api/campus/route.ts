import { NextResponse } from 'next/server';

export async function GET() {
  const backendOrigin = process.env.AUTH_BACKEND_ORIGIN ?? 'http://localhost:3001';
  try {
    const res = await fetch(`${backendOrigin}/api/campus`, {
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
