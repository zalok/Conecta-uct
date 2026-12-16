import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import { readBoundedJson } from '@/lib/appointments';
import { hashToken, sessionToken } from '@/lib/auth';
import { parseNotificationPreferencesInput, vapidConfig } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ROUTE = '/api/notifications/*' as const;

export const GET = withBackendKey(ROUTE, async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, ROUTE, undefined, 'configuration');

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const [preferences, subscriptions] = await Promise.all([
    store.getNotificationPreferences(account.id),
    store.listPushSubscriptions(account.id),
  ]);
  const vapid = vapidConfig();

  return Response.json(
    {
      vapidConfigured: Boolean(vapid),
      vapidPublicKey: vapid?.publicKey ?? null,
      subscriptionCount: subscriptions.length,
      preferences,
    },
    { headers: SAFE_HEADERS },
  );
});

export const PUT = withBackendKey(ROUTE, async (request) => {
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
    input = parseNotificationPreferencesInput(raw);
  } catch {
    return apiError(400, request, ROUTE);
  }

  const [preferences, subscriptions] = await Promise.all([
    store.upsertNotificationPreferences(account.id, input),
    store.listPushSubscriptions(account.id),
  ]);
  const vapid = vapidConfig();

  return Response.json(
    {
      vapidConfigured: Boolean(vapid),
      vapidPublicKey: vapid?.publicKey ?? null,
      subscriptionCount: subscriptions.length,
      preferences,
    },
    { headers: SAFE_HEADERS },
  );
});
