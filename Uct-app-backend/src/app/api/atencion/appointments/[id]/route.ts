import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import {
  isUuid,
  parseReconcileAppointmentInput,
  readBoundedJson,
  type ReconcileAppointmentInput,
} from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/atencion/appointments/*' as const;

function appointmentIdFromUrl(url: string): string {
  const path = new URL(url).pathname.replace(/\/+$/, '');
  return path.split('/').pop() ?? '';
}

export const PATCH = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const appointmentId = appointmentIdFromUrl(request.url);
  if (!isUuid(appointmentId)) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  let input: ReconcileAppointmentInput;
  try {
    const raw = await readBoundedJson(request);
    input = parseReconcileAppointmentInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  const updated = await store.reconcileAppointment(
    account.id,
    appointmentId,
    input
  );
  if (!updated) {
    return apiError(404, request, ROUTE, undefined, 'appointments_write');
  }

  return Response.json({ appointment: updated }, { headers: SAFE_HEADERS });
});

export const DELETE = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const appointmentId = appointmentIdFromUrl(request.url);
  if (!isUuid(appointmentId)) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const cancelled = await store.cancelAppointment(account.id, appointmentId);
  if (!cancelled) {
    return apiError(404, request, ROUTE, undefined, 'appointments_write');
  }

  return Response.json({ appointment: cancelled }, { headers: SAFE_HEADERS });
});
