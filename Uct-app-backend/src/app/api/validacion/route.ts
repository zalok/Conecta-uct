import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import { readBoundedJson } from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';
import {
  parseValidationFeedbackInput,
  type ParsedValidationFeedback,
} from '@/lib/validation-feedback';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/validacion' as const;

function pseudonymizeAccount(accountId: string): string {
  return hashToken(`uct-validation-v2:${accountId}`);
}

export const GET = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  try {
    const stats = await store.getValidationFeedbackStats(
      pseudonymizeAccount(account.id)
    );
    return Response.json(stats, { headers: SAFE_HEADERS });
  } catch {
    return apiError(503, request, ROUTE, undefined, 'validation_read');
  }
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

  let input: ParsedValidationFeedback;
  try {
    const raw = await readBoundedJson(request, 16_384);
    input = parseValidationFeedbackInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  try {
    const submission = await store.createValidationFeedback(
      pseudonymizeAccount(account.id),
      input
    );
    return Response.json(
      { submission },
      { status: 201, headers: SAFE_HEADERS }
    );
  } catch {
    return apiError(503, request, ROUTE, undefined, 'validation_write');
  }
});
