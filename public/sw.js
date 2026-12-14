/* Service worker : cache des ressources statiques + notifications push.
 * Objectif : deuxième visite quasi instantanée, y compris en 3G.
 * Aucune donnée Supabase ni réponse authentifiée n'est mise en cache.
 */

const VERSION = "v2";
const ASSET_CACHE = `assets-${VERSION}`;
const IMAGE_CACHE = `images-${VERSION}`;
const PAGE_CACHE = `pages-${VERSION}`;

const MAX_IMAGES = 60;

/* Un fichier sous /assets/ porte un hash : son contenu ne changera jamais. */
const isImmutableAsset = (url) => url.pathname.startsWith("/assets/");

const isImage = (url) =>
  /\.(?:webp|png|jpe?g|gif|svg|ico|avif)$/i.test(url.pathname);

const isCacheableResponse = (response) =>
  response && response.ok && response.type === "basic";

/* Évite de faire grossir indéfiniment le cache d'images. */
const trimCache = async (cacheName, maxEntries) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(
    keys.slice(0, keys.length - maxEntries).map((request) => cache.delete(request)),
  );
};

const networkFirst = async (request) => {
  const cache = await caches.open(PAGE_CACHE);

  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 4000),
      ),
    ]);

    if (isCacheableResponse(response)) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;

    return new Response(
      `<!doctype html><html lang="fr"><head><meta charset="utf-8">
       <meta name="viewport" content="width=device-width,initial-scale=1">
       <title>Hors ligne</title></head>
       <body style="font-family:system-ui;padding:2rem;text-align:center">
       <h1>Connexion indisponible</h1>
       <p>Cette page n'a pas pu être chargée. Vérifiez votre connexion puis réessayez.</p>
       </body></html>`,
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
};

const cacheFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (isCacheableResponse(response)) {
    cache.put(request, response.clone());
  }
  return response;
};

const staleWhileRevalidate = async (request) => {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        cache.put(request, response.clone());
        void trimCache(IMAGE_CACHE, MAX_IMAGES);
      }
      return response;
    })
    .catch(() => cached);

  return cached || network;
};

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([ASSET_CACHE, IMAGE_CACHE, PAGE_CACHE]);
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => !keep.has(name) && !name.startsWith("push-"))
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Ne jamais intercepter Supabase (données dynamiques et authentifiées).
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/src/") || url.pathname.startsWith("/@")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isImmutableAsset(url)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  if (isImage(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

/* ------------------------------------------------------------------ */
/* Notifications push (comportement inchangé)                          */
/* ------------------------------------------------------------------ */

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;

  try {
    payload = event.data.json();
  } catch {
    return;
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title
      : "VendorShell";

  const body =
    typeof payload.body === "string" && payload.body.trim()
      ? payload.body
      : "Nouvelle notification";

  const internalData =
    payload.data && typeof payload.data === "object" ? payload.data : {};

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: payload.icon || "/favicon.png",
      badge: payload.badge || "/favicon.png",
      data: internalData,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const notificationData = event.notification.data || {};

  const orderId =
    typeof notificationData.orderId === "string"
      ? notificationData.orderId
      : typeof notificationData.order_id === "string"
        ? notificationData.order_id
        : null;

  const targetUrl = orderId
    ? `/dashboard/leaderboard/orders/${orderId}`
    : "/dashboard";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const existingClient = clientList.find((client) =>
          client.url.includes("/dashboard"),
        );

        if (existingClient) {
          return existingClient.focus().then(() => {
            if ("navigate" in existingClient) {
              return existingClient.navigate(targetUrl);
            }
            return undefined;
          });
        }

        return clients.openWindow(targetUrl);
      }),
  );
});
