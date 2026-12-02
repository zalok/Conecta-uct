import { NextRequest, NextResponse } from 'next/server';
import type { BloqueHorario } from '@/types/atencion';

const GOOGLE_RPC_BASE =
  'https://calendar-pa.clients6.google.com/$rpc/google.internal.calendar.v1.AppointmentBookingService';

// Public client API key embedded by Google Calendar Web App Slots
const DEFAULT_GOOGLE_SLOTS_KEY = (process.env.GOOGLE_SLOTS_KEY ?? '');

interface ResolvedSchedule {
  slug: string;
  canonicalUrl: string;
  apiKey: string;
}

async function resolveGoogleSchedule(rawUrl: string): Promise<ResolvedSchedule | null> {
  try {
    const res = await fetch(rawUrl, {
      redirect: 'follow',
      cache: 'no-store',
    });
    const html = await res.text();
    const finalUrl = res.url;
    const match =
      finalUrl.match(/\/appointments\/schedules\/([A-Za-z0-9_-]+)/) ||
      html.match(/\/appointments\/schedules\/([A-Za-z0-9_-]+)/);
    if (!match) return null;

    const keyMatch = html.match(/AIza[0-9A-Za-z_-]{35}/);
    return {
      slug: match[1],
      canonicalUrl: `https://calendar.google.com/calendar/appointments/schedules/${match[1]}`,
      apiKey: keyMatch ? keyMatch[0] : DEFAULT_GOOGLE_SLOTS_KEY,
    };
  } catch {
    return null;
  }
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatSlotFromUnix(
  unixSec: number,
  durationMin: number,
  docenteId: string,
  modalidad: 'Presencial' | 'Virtual'
): BloqueHorario {
  const startDate = new Date(unixSec * 1000);
  const endDate = new Date((unixSec + durationMin * 60) * 1000);

  const tz = 'America/Santiago';

  // YYYY-MM-DD in Chile timezone
  const fechaIso = startDate.toLocaleDateString('en-CA', { timeZone: tz });

  const weekday = capitalize(
    startDate
      .toLocaleDateString('es-CL', { weekday: 'long', timeZone: tz })
      .replace('.', '')
  );
  const dayNum = startDate.toLocaleDateString('es-CL', {
    day: '2-digit',
    timeZone: tz,
  });
  const monthShort = capitalize(
    startDate
      .toLocaleDateString('es-CL', { month: 'short', timeZone: tz })
      .replace('.', '')
  );

  const fechaTexto = `${weekday} ${dayNum} ${monthShort}`;

  const inicio = startDate.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: tz,
  });
  const fin = endDate.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: tz,
  });

  return {
    id: `gcal-${docenteId}-${unixSec}`,
    docenteId,
    fecha: fechaIso,
    fechaTexto,
    inicio,
    fin,
    duracionMinutos: durationMin,
    modalidad,
    disponible: true,
    unixTimestamp: unixSec,
  };
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');
  const docenteId = req.nextUrl.searchParams.get('docenteId') || 'doc-test-01';

  if (!url) {
    return NextResponse.json({ error: 'Falta parámetro url' }, { status: 400 });
  }

  const resolved = await resolveGoogleSchedule(url);
  if (!resolved) {
    return NextResponse.json(
      { error: 'No se pudo resolver el Appointment Schedule de Google' },
      { status: 422 }
    );
  }

  const rpcHeaders = {
    Origin: 'https://calendar.google.com',
    Referer: 'https://calendar.google.com/',
    'X-Goog-Api-Key': resolved.apiKey,
    'Content-Type': 'application/json+protobuf',
    'X-User-Agent': 'grpc-web-javascript/0.1',
  };

  const nowSec = Math.floor(Date.now() / 1000) - 3600;
  const endSec = nowSec + 30 * 86400;

  try {
    const [defRes, slotsRes] = await Promise.all([
      fetch(`${GOOGLE_RPC_BASE}/GetAppointmentServiceDefinition`, {
        method: 'POST',
        headers: rpcHeaders,
        body: JSON.stringify([null, null, resolved.slug]),
        cache: 'no-store',
      }),
      fetch(`${GOOGLE_RPC_BASE}/ListAvailableSlots`, {
        method: 'POST',
        headers: rpcHeaders,
        body: JSON.stringify([
          null,
          null,
          resolved.slug,
          null,
          [[nowSec], [endSec]],
        ]),
        cache: 'no-store',
      }),
    ]);

    if (!slotsRes.ok) {
      return NextResponse.json(
        { error: 'El calendario no tiene bloques activos o fue modificado en Google' },
        { status: 404 }
      );
    }

    const defJson = defRes.ok ? await defRes.json() : null;
    const slotsJson = await slotsRes.json();

    // Extract metadata from GetAppointmentServiceDefinition
    // defJson?.[0] => [null, "Alumnos-TEST", "Oficina 123 Prueba", "Estudiante Demo", [...], [[30], ...]]
    const serviceDef = Array.isArray(defJson) ? defJson[0] : null;
    const scheduleTitle: string = serviceDef?.[1] || 'Atención de Alumnos';
    const scheduleLocation: string = serviceDef?.[2] || 'Oficina Docente';
    const defaultDurationMin = Number(serviceDef?.[5]?.[0]?.[0]) || 30;

    const modalidad: 'Presencial' | 'Virtual' =
      scheduleLocation.toLowerCase().includes('meet') ||
      scheduleLocation.toLowerCase().includes('virtual')
        ? 'Virtual'
        : 'Presencial';

    // Parse slots array: [[[[["1793389500"],30]],[[["1793391600"],30]]]]
    const rawSlotGroups = Array.isArray(slotsJson?.[0]) ? slotsJson[0] : [];

    const bloques: BloqueHorario[] = [];
    for (const entry of rawSlotGroups) {
      const slotInfo = entry?.[0];
      const unixStr = slotInfo?.[0]?.[0];
      const durationMin = Number(slotInfo?.[1] || defaultDurationMin);
      const unixSec = Number(unixStr);
      if (Number.isFinite(unixSec) && unixSec > 1000000) {
        bloques.push(
          formatSlotFromUnix(unixSec, durationMin, docenteId, modalidad)
        );
      }
    }

    return NextResponse.json(
      {
        slug: resolved.slug,
        canonicalUrl: resolved.canonicalUrl,
        title: scheduleTitle,
        location: scheduleLocation,
        durationMinutes: defaultDurationMin,
        bloques,
        syncedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Fallo de red consultando Google Appointment Schedule' },
      { status: 500 }
    );
  }
}
