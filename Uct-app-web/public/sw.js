const CACHE_NAME = "uct-pwa-v3";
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
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(PRECACHE_URLS);
        const offlineResponse = await cache.match(OFFLINE_URL);
        if (!offlineResponse) return;
        const html = await offlineResponse.text();
        const matches = html.match(/\/_next\/static\/[^"'\s<>]+\.(?:js|css)/g) || [];
        const staticUrls = [...new Set(matches)];
        await Promise.allSettled(staticUrls.map((assetUrl) => cache.add(assetUrl)));
      })
      .then(() => self.skipWaiting()),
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

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      try {
        data = event.data ? event.data.json() : {};
      } catch {
        data = { body: event.data ? event.data.text() : "" };
      }

      const payload = {
        title: typeof data.title === "string" && data.title ? data.title : "Conecta UCT",
        body:
          typeof data.body === "string" && data.body
            ? data.body
            : "Tienes una actividad académica próxima.",
        url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/horarios",
        tag: typeof data.tag === "string" && data.tag ? data.tag : "uct-reminder",
        eventType: typeof data.eventType === "string" ? data.eventType : "class",
        subject: typeof data.subject === "string" ? data.subject : undefined,
        location: typeof data.location === "string" ? data.location : undefined,
        eventTime: typeof data.eventTime === "string" ? data.eventTime : undefined,
      };

      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const visibleClient = windowClients.find(
        (client) => client.visibilityState === "visible" && client.focused,
      );

      if (visibleClient) {
        visibleClient.postMessage({
          type: "UCT_IN_APP_NOTIFICATION",
          payload,
        });
        if (payload.eventType !== "test") {
          return;
        }
      }

      await self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: "/pwa/icon-192.png",
        badge: "/pwa/icon-192.png",
        tag: payload.tag,
        data: { url: payload.url },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetPath =
    event.notification.data && typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/horarios";
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (new URL(client.url).origin === self.location.origin && "focus" in client) {
            if ("navigate" in client && client.url !== targetUrl) {
              return client.navigate(targetUrl).then(() => client.focus());
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
