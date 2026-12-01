import { NextResponse } from 'next/server';
import { authProxyConfig } from '@/features/auth/server';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const ALLOWED_METHODS: Record<string, readonly string[]> = {
  preferences: ['GET', 'PUT'],
  subscribe: ['POST', 'DELETE'],
  test: ['POST'],
};

const MAX_BODY_BYTES = 16_384;
const SESSION_COOKIE_REGEX = /(?:^|;)\s*uct-session=([A-Za-z0-9_-]{43})(?=;|$)/;

function proxyError(status: number, allow?: readonly string[]) {
  return NextResponse.json(
    {
      error: {
        code: 'REQUEST_FAILED',
        message: 'No se pudo completar la solicitud.',
        requestId: crypto.randomUUID(),
      },
    },
    {
      status,
      headers: {
        ...SAFE_HEADERS,
        ...(allow ? { Allow: allow.join(', ') } : {}),
      },
    },
  );
}

async function handle(
  request: Request,
  context: { params: Promise<{ action: string }> },
): Promise<Response> {
  const { action } = await context.params;
  const allowed = ALLOWED_METHODS[action];
  if (!allowed) return proxyError(404);
  if (!allowed.includes(request.method)) return proxyError(405, allowed);

  const config = authProxyConfig();
  if (!config) return proxyError(503);

  const isMutation = request.method !== 'GET';
  if (isMutation) {
    const frontendOrigin = request.headers.get('origin') ?? config.frontend;
    if (!config.frontendOrigins.includes(frontendOrigin)) {
      return proxyError(400);
    }
  }

  const headers = new Headers({ Accept: 'application/json' });
  const token = request.headers.get('cookie')?.match(SESSION_COOKIE_REGEX)?.[1];
  if (token) {
    headers.set('Cookie', `uct-session=${token}`);
  }
  if (isMutation) {
    headers.set('Origin', config.backend);
  }

  let body: string | undefined;
  if (action !== 'test' && (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE')) {
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
      return proxyError(415);
    }
    const text = await request.text();
    if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
      return proxyError(413);
    }
    body = text;
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(`${config.backend}/api/notifications/${action}`, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    });

    if (!response.headers.get('content-type')?.includes('application/json')) {
      return proxyError(502);
    }

    const payload = await response.text();
    return new NextResponse(payload, {
      status: response.status,
      headers: {
        ...SAFE_HEADERS,
        'Content-Type': 'application/json',
        ...(response.status === 401 ? { 'WWW-Authenticate': 'Bearer' } : {}),
      },
    });
  } catch {
    return proxyError(502);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
