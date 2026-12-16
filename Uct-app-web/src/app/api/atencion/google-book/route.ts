import { NextResponse } from 'next/server';
import { proxyAppointmentRequest } from '@/lib/appointment-proxy';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export async function POST(request: Request) {
  return proxyAppointmentRequest(request, '/api/atencion/google-book');
}

export async function DELETE(request: Request) {
  return proxyAppointmentRequest(request, '/api/atencion/google-book');
}

export async function GET(request: Request) {
  const eventId = new URL(request.url).searchParams.get('eventId')?.trim();
  if (!eventId || eventId.length > 256) {
    return NextResponse.json(
      {
        error: {
          code: 'REQUEST_FAILED',
          message: 'No se pudo completar la solicitud.',
          requestId: crypto.randomUUID(),
        },
      },
      { status: 400, headers: SAFE_HEADERS }
    );
  }

  return proxyAppointmentRequest(
    request,
    `/api/atencion/google-book?eventId=${encodeURIComponent(eventId)}`
  );
}
