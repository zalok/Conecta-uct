import { NextRequest, NextResponse } from 'next/server';

const BACKEND_ORIGIN =
  process.env.AUTH_BACKEND_ORIGIN || 'http://localhost:3001';

export async function POST(req: NextRequest) {
  let bodyText: string;
  try {
    bodyText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }

  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/atencion/google-book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: BACKEND_ORIGIN,
      },
      body: bodyText,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({
      bookedInGoogle: false,
      reason: 'Backend de reserva no disponible temporalmente',
    });
  }
}

export async function DELETE(req: NextRequest) {
  let bodyText: string;
  try {
    bodyText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }

  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/atencion/google-book`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Origin: BACKEND_ORIGIN,
      },
      body: bodyText,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({
      deletedInGoogle: false,
      reason: 'Backend de cancelación no disponible temporalmente',
    });
  }
}

export async function GET(req: NextRequest) {
  const eventId = req.nextUrl.searchParams.get('eventId');
  if (!eventId) {
    return NextResponse.json({ error: 'Falta eventId' }, { status: 400 });
  }

  try {
    const res = await fetch(
      `${BACKEND_ORIGIN}/api/atencion/google-book?eventId=${encodeURIComponent(eventId)}`,
      {
        headers: { Origin: BACKEND_ORIGIN },
      }
    );
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ exists: true, status: 'active' });
  }
}
