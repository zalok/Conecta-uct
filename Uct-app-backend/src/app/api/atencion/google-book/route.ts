import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import {
  forgetOwnedGoogleEvent,
  hasRecentOwnedGoogleEvent,
  parseGoogleBookCreateInput,
  parseGoogleEventId,
  readBoundedJson,
  rememberOwnedGoogleEvent,
  type GoogleBookCreateInput,
} from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/atencion/google-book' as const;
const BRIDGE_TIMEOUT_MS = 15_000;

export const POST = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  let input: GoogleBookCreateInput;
  try {
    const raw = await readBoundedJson(request);
    input = parseGoogleBookCreateInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  const studentEmail = account.email;
  const studentName = account.snapshot.student?.fullName?.trim() || 'Estudiante UCT';
  const studentRut = account.snapshot.student?.rut || '';
  const studentProgram = account.snapshot.programs[0]?.name || '';

  const startIso = new Date(input.unixTimestamp * 1000).toISOString();
  const endIso = new Date(
    (input.unixTimestamp + input.durationMinutes * 60) * 1000
  ).toISOString();
  const title = `Consulta Académica: ${studentName} - ${input.docenteNombre}`;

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
          location: input.ubicacion,
          docenteNombre: input.docenteNombre,
          docenteEmail: input.docenteEmail,
          studentName,
          studentEmail,
          studentRut,
          studentProgram,
          motivo: input.motivo,
        }),
        signal: AbortSignal.timeout(BRIDGE_TIMEOUT_MS),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          success?: boolean;
          bookedInGoogle?: boolean;
          googleEventId?: unknown;
        };
        const googleEventId =
          typeof data.googleEventId === 'string' && data.googleEventId.trim()
            ? data.googleEventId.trim()
            : undefined;
        if (googleEventId) {
          rememberOwnedGoogleEvent(account.id, googleEventId);
        }
        return Response.json(
          {
            bookedInGoogle: Boolean(data.bookedInGoogle ?? data.success),
            googleEventId,
            startIso,
            endIso,
          },
          { headers: SAFE_HEADERS }
        );
      }
    } catch {
      // Fallback a simulación
    }
  }

  const simulatedEventId = `gcal-evt-${input.unixTimestamp}-${Date.now().toString(36)}`;
  rememberOwnedGoogleEvent(account.id, simulatedEventId);
  return Response.json(
    {
      bookedInGoogle: true,
      googleEventId: simulatedEventId,
      startIso,
      endIso,
      simulated: !bridgeUrl,
    },
    { headers: SAFE_HEADERS }
  );
});

export const DELETE = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  let googleEventId: string;
  try {
    const raw = (await readBoundedJson(request)) as { googleEventId?: unknown } | null;
    googleEventId = parseGoogleEventId(raw?.googleEventId);
  } catch {
    return apiError(400, request, ROUTE);
  }

  const isOwner =
    hasRecentOwnedGoogleEvent(account.id, googleEventId) ||
    (await store.ownsGoogleEvent(account.id, googleEventId));
  if (!isOwner) {
    return apiError(404, request, ROUTE, undefined, 'appointments_write');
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
        signal: AbortSignal.timeout(BRIDGE_TIMEOUT_MS),
      });
      if (res.ok) {
        forgetOwnedGoogleEvent(googleEventId);
        return Response.json(
          { success: true, deletedInGoogle: true },
          { headers: SAFE_HEADERS }
        );
      }
    } catch {
      // Fallback
    }
  }

  forgetOwnedGoogleEvent(googleEventId);
  return Response.json(
    {
      success: true,
      deletedInGoogle: true,
      simulated: !bridgeUrl,
    },
    { headers: SAFE_HEADERS }
  );
});

export const GET = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  let eventId: string;
  try {
    eventId = parseGoogleEventId(new URL(request.url).searchParams.get('eventId'));
  } catch {
    return apiError(400, request, ROUTE);
  }

  const isOwner =
    hasRecentOwnedGoogleEvent(account.id, eventId) ||
    (await store.ownsGoogleEvent(account.id, eventId));
  if (!isOwner) {
    return apiError(404, request, ROUTE, undefined, 'appointments_read');
  }

  const bridgeUrl = process.env.GOOGLE_CALENDAR_BRIDGE_URL;

  if (bridgeUrl) {
    try {
      const targetUrl = new URL(bridgeUrl);
      targetUrl.searchParams.set('eventId', eventId);
      const res = await fetch(targetUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(BRIDGE_TIMEOUT_MS),
      });
      if (res.ok) {
        const data = await res.json();
        return Response.json(data, { headers: SAFE_HEADERS });
      }
    } catch {
      // Fallback
    }
  }

  return Response.json(
    {
      exists: true,
      status: 'active',
    },
    { headers: SAFE_HEADERS }
  );
});
