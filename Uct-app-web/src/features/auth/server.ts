import { NextResponse } from "next/server";
import { DEV_FRONTEND_ORIGIN } from '@/lib/dev-origin';

export function authProxyConfig(env: Record<string, string | undefined> = process.env) {
  try {
    const apiKey = env.BACKEND_API_KEY;
    if (!apiKey || !/^[0-9a-f]{64}$/.test(apiKey)) return null;
    const frontend = new URL(env.AUTH_FRONTEND_ORIGIN ?? "http://localhost:3000");
    const backend = new URL(env.AUTH_BACKEND_ORIGIN ?? "http://localhost:3001");
    for (const url of [frontend, backend]) {
      if (url.username || url.password || url.search || url.hash || url.pathname !== "/") return null;
      const localFrontend = url === frontend && env.NODE_ENV === 'development' && url.origin === DEV_FRONTEND_ORIGIN;
      if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)) && !localFrontend) return null;
    }
    return { frontend: frontend.origin, backend: backend.origin, apiKey,
      frontendOrigins: [frontend.origin, ...(env.NODE_ENV === 'development' ? [DEV_FRONTEND_ORIGIN] : [])] };
  } catch { return null; }
}

export function fetchBackend(
  config: NonNullable<ReturnType<typeof authProxyConfig>>,
  path: string,
  init: RequestInit,
) {
  if (!path.startsWith('/api/')) throw new Error('Ruta de backend inválida');
  const headers = new Headers(init.headers);
  headers.set('x-uct-backend-key', config.apiKey);
  return fetch(`${config.backend}${path}`, { ...init, headers, redirect: 'manual' });
}

function failure(request: Request, status: number, allow?: string) {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", ...(allow ? { Allow: allow } : {}) };
  const response = Response.json({ error: { code: "REQUEST_FAILED", message: "No se pudo completar la solicitud.", requestId: crypto.randomUUID() } }, { status, headers });
  return request.method === "HEAD" ? new Response(null, { status, headers }) : response;
}

async function boundedBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  let length = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 16_384) { await reader.cancel(); throw new RangeError(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks).toString("utf8");
}

// Browser -> same-origin frontend handler -> fixed backend. No portal/Supabase access here.
export async function proxyAuth(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname;
  const method = ({ "/api/auth/login": "POST", "/api/auth/session": "GET", "/api/auth/malla": "GET", "/api/auth/logout": "POST" } as Record<string, string>)[path];
  if (!method) return failure(request, 404);
  if (request.method !== method) return failure(request, 405, method);
  const config = authProxyConfig();
  if (!config) return failure(request, 503);
  const frontendOrigin = request.headers.get('origin') ?? config.frontend;
  if (method === "POST" && !config.frontendOrigins.includes(frontendOrigin)) return failure(request, 400);
  const headers = new Headers({ Accept: "application/json" });
  // Cache Components supplies a tracked Request; do not wrap it in another Request.
  const token = request.headers.get("cookie")?.match(/(?:^|;)\s*uct-session=([A-Za-z0-9_-]{43})(?=;|$)/)?.[1];
  if (token) headers.set("Cookie", `uct-session=${token}`);
  if (method === "POST") headers.set("Origin", config.backend);
  let body: string | undefined;
  if (path === "/api/auth/login") {
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return failure(request, 415);
    try { body = await boundedBody(request); } catch { return failure(request, 413); }
    headers.set("Content-Type", "application/json");
  }
  try {
    const response = await fetchBackend(config, path, {
      method, headers, body, cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(150_000)]),
    });
    if (response.status !== 204 && !response.headers.get("content-type")?.includes("application/json")) return failure(request, 502);
    const output = new NextResponse(response.status === 204 ? null : response.body, { status: response.status, headers: {
      "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
      ...(response.status === 204 ? {} : { "Content-Type": "application/json" }),
      ...(response.status === 401 ? { "WWW-Authenticate": "Bearer" } : {}),
    } });
    for (const cookie of response.headers.getSetCookie()) {
      const match = cookie.match(/^uct-session=([A-Za-z0-9_-]*)(?:;|$)/);
      if (!match || (match[1] && match[1].length !== 43)) continue;
      const maxAge = match[1] ? Math.max(0, Math.min(604800, Number(cookie.match(/max-age=(\d+)/i)?.[1] ?? 604800))) : 0;
      output.cookies.set("uct-session", match[1], { httpOnly: true, secure: (method === 'POST' ? frontendOrigin : config.frontend).startsWith("https:"), sameSite: "lax", path: "/", maxAge });
    }
    return output;
  } catch { return failure(request, 502); }
}
