import { backendConfig } from '@/lib/academic-store';
import { apiError, withApiErrors } from '@/lib/api-errors';
import {
  cronSecret,
  dispatchDueNotifications,
  isAuthorizedCronRequest,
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

export const POST = withApiErrors(ROUTE, async (request) => {
  const config = backendConfig();
  const vapid = vapidConfig();
  const secret = cronSecret();
  if (!config || !vapid || !secret) {
    return apiError(503, request, ROUTE, undefined, 'configuration');
  }

  if (!isAuthorizedCronRequest(request, secret)) {
    return apiError(401, request, ROUTE, undefined, 'notifications_send');
  }

  const summary = await dispatchDueNotifications(config);
  return Response.json(summary, { headers: SAFE_HEADERS });
});
