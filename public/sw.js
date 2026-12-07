const cachePrefix = "para-hesaplayici-offline-";
// Change the version when updating the offline page.
const cacheName = `${cachePrefix}v2`;
const offlinePath = "/pwa/offline.html";
const offlineRoutes = new Set([
  "/",
  "/hesaplama-araclari",
  "/borc-yapilandirma-hesaplama",
  "/maas-alim-gucu-hesaplama",
  "/harcamanin-firsat-maliyeti",
  "/karar-defteri",
  "/karar-raporu",
]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(offlinePath, { cache: "reload" }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (url.origin !== self.location.origin || !offlineRoutes.has(path)) return;

  event.respondWith((async () => {
    try {
      return await fetch(request, { cache: "no-store" });
    } catch {
      const cache = await caches.open(cacheName);
      const offline = await cache.match(offlinePath);
      if (!offline) return Response.error();
      return new Response(offline.body, {
        status: 503,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }
  })());
});
