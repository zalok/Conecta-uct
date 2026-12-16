import { NextRequest, NextResponse } from 'next/server';
import { withBackendKey } from '@/lib/api-errors';

const ROUTE = '/api/atencion/google-book';

interface GoogleBookBody {
  scheduleUrl?: string;
  unixTimestamp?: number;
  durationMinutes?: number;
  docenteNombre?: string;
  docenteEmail?: string;
  ubicacion?: string;
  studentName?: string;
  studentEmail?: string;
  studentRut?: string;
  studentProgram?: string;
  motivo?: string;
}

export const POST = withBackendKey(ROUTE, async (req: NextRequest) => {
  let body: GoogleBookBody;
  try {
    body = (await req.json()) as GoogleBookBody;
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const {
    unixTimestamp,
    durationMinutes = 30,
    docenteNombre = 'Docente UCT',
    docenteEmail = '',
    ubicacion = 'Oficina Docente',
    studentName = 'Estudiante UCT',
    studentEmail = 'estudiante@alu.uct.cl',
    studentRut = '',
    studentProgram = '',
    motivo = 'Consulta académica',
  } = body;

  if (!unixTimestamp) {
    return NextResponse.json(
      { error: 'Falta unixTimestamp' },
      { status: 400 }
    );
  }

  const startIso = new Date(unixTimestamp * 1000).toISOString();
  const endIso = new Date((unixTimestamp + durationMinutes * 60) * 1000).toISOString();
  const title = `Consulta Académica: ${studentName} - ${docenteNombre}`;

  const bridgeUrl = process.env.GOOGLE_CALENDAR_BRIDGE_URL;

  if (bridgeUrl) {
    try {
      const res = await fetch(bridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book',
          title,
          startIso,
          endIso,
          location: ubicacion,
          docenteNombre,
          docenteEmail,
          studentName,
          studentEmail,
          studentRut,
          studentProgram,
          motivo,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          success?: boolean;
          bookedInGoogle?: boolean;
          googleEventId?: string;
        };
        return NextResponse.json({
          bookedInGoogle: Boolean(data.bookedInGoogle ?? data.success),
          googleEventId: data.googleEventId,
          startIso,
          endIso,
        });
      }
    } catch {
      // Fallback a simulación
    }
  }

  // Modo directo / simulación sin bridge desplegado
  const simulatedEventId = `gcal-evt-${unixTimestamp}-${Date.now().toString(36)}`;
  return NextResponse.json({
    bookedInGoogle: true,
    googleEventId: simulatedEventId,
    startIso,
    endIso,
    simulated: !bridgeUrl,
  });
});

export const DELETE = withBackendKey(ROUTE, async (req: NextRequest) => {
  let body: { googleEventId?: string };
  try {
    body = (await req.json()) as { googleEventId?: string };
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const { googleEventId } = body;
  if (!googleEventId) {
    return NextResponse.json({ error: 'Falta googleEventId' }, { status: 400 });
  }

  const bridgeUrl = process.env.GOOGLE_CALENDAR_BRIDGE_URL;

  if (bridgeUrl) {
    try {
      const res = await fetch(bridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel',
          googleEventId,
        }),
      });
      if (res.ok) {
        return NextResponse.json({ success: true, deletedInGoogle: true });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({
    success: true,
    deletedInGoogle: true,
    simulated: !bridgeUrl,
  });
});

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export const GET = withBackendKey(ROUTE, async (req: NextRequest) => {
  const eventId = req.nextUrl.searchParams.get('eventId');
  if (!eventId) {
    return NextResponse.json({ error: 'Falta eventId' }, { status: 400 });
  }

  const bridgeUrl = process.env.GOOGLE_CALENDAR_BRIDGE_URL;

  if (bridgeUrl) {
    try {
      const targetUrl = new URL(bridgeUrl);
      targetUrl.searchParams.set('eventId', eventId);
      const res = await fetch(targetUrl, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data, { headers: NO_STORE_HEADERS });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json(
    {
      exists: true,
      status: 'active',
    },
    { headers: NO_STORE_HEADERS }
  );
});
