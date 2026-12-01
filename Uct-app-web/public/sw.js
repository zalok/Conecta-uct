const CACHE_NAME = "uct-pwa-v2";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
  "/images/logouct_blanco.png",
  "/images/isotipo-uct.png",
];
const STATIC_PREFIXES = ["/pwa/", "/icons/", "/images/", "/campus/", "/_next/static/"];

function isBypassedPath(pathname) {
  return (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/sw.js" ||
    pathname === "/manifest.webmanifest"
  );
}

function isStaticPath(pathname) {
  if (isBypassedPath(pathname)) return false;
  return STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== "basic") return false;
  const cacheControl = response.headers.get("cache-control") || "";
  return !cacheControl.toLowerCase().includes("no-store");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(PRECACHE_URLS);
      const offlineResponse = await cache.match(OFFLINE_URL);
      if (!offlineResponse) return;
      const html = await offlineResponse.text();
      const matches = html.match(/\/_next\/static\/[^"'\s<>]+\.(?:js|css)/g) || [];
      const staticUrls = [...new Set(matches)];
      await Promise.allSettled(staticUrls.map((assetUrl) => cache.add(assetUrl)));
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("uct-pwa-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isBypassedPath(url.pathname)) return;

  // Navegaciones: Network-First sin cachear HTML autenticado; cae a /offline si no hay red.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response(
            "<!doctype html><html lang='es'><meta charset='utf-8'><title>Sin conexión | Conecta UCT</title><body style='font-family:system-ui;padding:2rem'><h1>Sin conexión</h1><p>Revisa tu conexión e inténtalo nuevamente.</p></body></html>",
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            },
          )
        );
      }),
    );
    return;
  }

  // Activos estáticos propios: Stale-While-Revalidate.
  if (isStaticPath(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (isCacheableResponse(response)) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const networkResponse = await networkPromise;
        return networkResponse || Response.error();
      }),
    );
  }
});
