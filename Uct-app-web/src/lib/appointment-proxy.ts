import { NextResponse } from 'next/server';
import { authProxyConfig } from '@/features/auth/server';

const SAFE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const MAX_BODY_BYTES = 16_384;
const SESSION_COOKIE_REGEX = /(?:^|;)\s*uct-session=([A-Za-z0-9_-]{43})(?=;|$)/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function proxyError(status: number) {
  return NextResponse.json(
    {
      error: {
        code: 'REQUEST_FAILED',
        message: 'No se pudo completar la solicitud.',
        requestId: crypto.randomUUID(),
      },
    },
    { status, headers: SAFE_HEADERS }
  );
}

export function isValidAppointmentUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export async function proxyAppointmentRequest(
  request: Request,
  backendPath: string
): Promise<Response> {
  const method = request.method;
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
    return proxyError(405);
  }

  const config = authProxyConfig();
  if (!config) return proxyError(503);

  if (method !== 'GET') {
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
  if (method !== 'GET') {
    headers.set('Origin', config.backend);
  }

  let body: string | undefined;
  const contentType = request.headers.get('content-type')?.split(';')[0].trim();
  if (method === 'POST' || method === 'PATCH' || (method === 'DELETE' && Boolean(contentType))) {
    if (contentType !== 'application/json') {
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
    const response = await fetch(`${config.backend}${backendPath}`, {
      method,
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
