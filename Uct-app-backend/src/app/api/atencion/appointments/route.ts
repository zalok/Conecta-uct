import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import {
  AppointmentConflictError,
  parseCreateAppointmentInput,
  readBoundedJson,
  type CreateAppointmentInput,
} from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/atencion/appointments' as const;

export const GET = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const payload = await store.listAppointments(account.id);
  return Response.json(payload, { headers: SAFE_HEADERS });
});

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

  let input: CreateAppointmentInput;
  try {
    const raw = await readBoundedJson(request);
    input = parseCreateAppointmentInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  try {
    const appointment = await store.createAppointment(account.id, input);
    if (!appointment) {
      return apiError(400, request, ROUTE);
    }
    return Response.json({ appointment }, { status: 201, headers: SAFE_HEADERS });
  } catch (error) {
    if (error instanceof AppointmentConflictError) {
      return apiError(409, request, ROUTE, undefined, 'appointments_write');
    }
    throw error;
  }
});
