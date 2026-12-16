import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withBackendKey } from '@/lib/api-errors';
import { hashToken, sessionToken } from '@/lib/auth';
import {
  buildTestNotificationPayload,
  sendWebPushToSubscriptions,
  vapidConfig,
} from '@/lib/notifications';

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
  const vapid = vapidConfig();
  if (!config || !vapid) {
    return apiError(503, request, ROUTE, undefined, 'configuration');
  }
  if (request.headers.get('origin') !== config.origin) {
    return apiError(400, request, ROUTE);
  }

  const token = sessionToken(request);
  const store = academicStore(config);
  const account = token ? await store.session(hashToken(token)) : null;
  if (!account) return apiError(401, request, ROUTE, undefined, 'session_read');

  const subscriptions = await store.listPushSubscriptions(account.id);
  const payload = buildTestNotificationPayload(account.snapshot);
  const result = await sendWebPushToSubscriptions(vapid, subscriptions, payload);

  if (result.goneEndpoints.length > 0) {
    await store.deletePushSubscriptionsByEndpoints(result.goneEndpoints);
  }

  return Response.json(
    {
      sent: result.sent,
      failed: result.failed,
      removed: result.goneEndpoints.length,
      payload,
    },
    { headers: SAFE_HEADERS },
  );
});
