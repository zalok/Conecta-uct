import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import { readBoundedJson } from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';
import { parsePushSubscriptionInput, parseUnsubscribeInput } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/notifications/*' as const;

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

  let input;
  try {
    const raw = await readBoundedJson(request);
    input = parsePushSubscriptionInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  await store.upsertPushSubscription(account.id, input);
  const [subscriptions, preferences] = await Promise.all([
    store.listPushSubscriptions(account.id),
    store.getNotificationPreferences(account.id),
  ]);

  return Response.json(
    { subscriptionCount: subscriptions.length, preferences },
    { status: 201, headers: SAFE_HEADERS },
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

  let endpoint: string;
  try {
    const raw = await readBoundedJson(request);
    endpoint = parseUnsubscribeInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  await store.deletePushSubscription(account.id, endpoint);
  const subscriptions = await store.listPushSubscriptions(account.id);

  return Response.json(
    { subscriptionCount: subscriptions.length },
    { headers: SAFE_HEADERS },
  );
});
