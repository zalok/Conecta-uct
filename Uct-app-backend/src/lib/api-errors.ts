const categories = {
  400: 'invalid_request',
  401: 'unauthenticated',
  404: 'unavailable_resource',
  405: 'unsupported_method',
  413: 'payload_too_large',
  415: 'unsupported_media',
  429: 'rate_limited',
  500: 'unexpected_failure',
  503: 'dependency_unavailable',
} as const;

export type ApiErrorStatus = keyof typeof categories;
// Static route labels only: never log URL paths, IDs or query strings.
export type ApiRoute = '/api/health' | '/api/auth/*' | '/api/*';

export function apiError(
  status: ApiErrorStatus,
  request: Request,
  route: ApiRoute,
  allow?: string,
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

export function withApiErrors(
  route: ApiRoute,
  handler: (request: Request) => Response | Promise<Response>,
) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handler(request);
    } catch {
      // Do not serialize exceptions: even their messages can contain secrets.
      return apiError(500, request, route);
    }
  };
}
