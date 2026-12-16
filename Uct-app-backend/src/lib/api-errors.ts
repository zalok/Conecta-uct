import { timingSafeEqual } from 'node:crypto';

const categories = {
  400: 'invalid_request',
  401: 'unauthenticated',
  404: 'unavailable_resource',
  405: 'unsupported_method',
  409: 'conflict',
  413: 'payload_too_large',
  415: 'unsupported_media',
  429: 'rate_limited',
  500: 'unexpected_failure',
  503: 'dependency_unavailable',
} as const;

export type ApiErrorStatus = keyof typeof categories;
const diagnosticStages = [
  'configuration', 'browser_capacity', 'browser_launch', 'browser_navigation', 'browser_form', 'browser_captcha',
  'browser_submit', 'browser_response', 'portal_auth', 'cache_lookup', 'academic_sync', 'academic_entry',
  'academic_registrations', 'academic_identity', 'academic_registration_selector', 'academic_registration_values',
  'academic_program', 'academic_courses', 'academic_course_selector', 'academic_course_identity', 'academic_course_code',
  'academic_course_label', 'academic_course_count', 'academic_attendance', 'academic_schedule_context', 'academic_schedule',
  'academic_grade_courses', 'academic_grades',
  'cache_write', 'session_read', 'session_write', 'session_revoke',
  'appointments_read', 'appointments_write',
  'validation_read', 'validation_write',
  'notifications_read', 'notifications_write', 'notifications_send',
] as const;
export type DiagnosticStage = typeof diagnosticStages[number];
// Static route labels only: never log URL paths, IDs or query strings.
export type ApiRoute =
  | '/api/health'
  | '/api/auth/*'
  | '/api/campus'
  | '/api/atencion/google-book'
  | '/api/atencion/appointments'
  | '/api/atencion/appointments/*'
  | '/api/validacion'
  | '/api/notifications/*'
  | '/api/*';

export function apiError(
  status: ApiErrorStatus,
  request: Request,
  route: ApiRoute,
  allow?: string,
  stage?: DiagnosticStage,
  upstreamStatus?: number,
): Response {
  const requestId = crypto.randomUUID();
  const method = /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(request.method)
    ? request.method : 'OTHER';

  console.error(JSON.stringify({
    requestId,
    timestamp: new Date().toISOString(),
    method,
    route,
    status,
    category: categories[status],
    ...(stage && diagnosticStages.includes(stage) ? { stage } : {}),
    ...(Number.isInteger(upstreamStatus) && upstreamStatus! >= 100 && upstreamStatus! <= 599 ? { upstreamStatus } : {}),
  }));

  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
  if (status === 401) headers['WWW-Authenticate'] = 'Bearer';
  if (status === 405 && allow) headers.Allow = allow;

  const response = Response.json({
    error: {
      code: 'REQUEST_FAILED',
      message: 'No se pudo completar la solicitud.',
      requestId,
    },
  }, { status, headers });

  // HEAD has the same status and headers as GET, with no response body.
  return request.method === 'HEAD'
    ? new Response(null, { status, headers: response.headers })
    : response;
}

export function withApiErrors<T extends Request>(
  route: ApiRoute,
  handler: (request: T) => Response | Promise<Response>,
) {
  return async (request: T): Promise<Response> => {
    try {
      return await handler(request);
    } catch {
      // Do not serialize exceptions: even their messages can contain secrets.
      return apiError(500, request, route);
    }
  };
}

export function withBackendKey<T extends Request>(
  route: ApiRoute,
  handler: (request: T) => Response | Promise<Response>,
) {
  return withApiErrors(route, (request: T) => {
    const key = process.env.BACKEND_API_KEY;
    if (!key || !/^[0-9a-f]{64}$/.test(key)) {
      return apiError(503, request, route, undefined, 'configuration');
    }

    const provided = request.headers.get('x-uct-backend-key');
    if (!provided || !/^[0-9a-f]{64}$/.test(provided) ||
        !timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(provided, 'hex'))) {
      return apiError(401, request, route);
    }

    return handler(request);
  });
}
