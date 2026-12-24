// Lets saved digests open without a connection. It keeps one empty page and the site's own scripts, styles and fonts.
// It never touches /api, never keeps what the reader wrote (that is in IndexedDB), and always prefers the network.
const CACHE = "lawlite-1";
const SHELL = "/offline";

const assetsIn = (text) => [...new Set(text.match(/\/_next\/static\/[^"'\\\s)?]+\.(?:js|css|woff2)/g) || [])];

/** Saves the empty page with everything it needs. Does nothing when the site has not changed. */
async function refresh() {
  const cache = await caches.open(CACHE);
  const page = await fetch(SHELL, { cache: "no-store" });
  if (!page.ok || page.redirected) return;
  const html = await page.clone().text();
  const old = await cache.match(SHELL);
  if (old && (await old.text()) === html) return;

  const files = new Set(["/look.js", ...assetsIn(html)]);
  for (const url of [...files].filter((f) => f.endsWith(".css"))) {
    const css = await (await fetch(url)).text();
    for (const m of css.matchAll(/url\(["']?([^"')]+\.woff2)/g)) files.add(new URL(m[1], new URL(url, location.origin)).pathname);
  }
  await Promise.all([...files].map(async (url) => (url !== "/look.js" && (await cache.match(url))) || cache.add(url)));
  // Only now, so the saved page never points to a file that is not there.
  await cache.put(SHELL, page);
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (path !== SHELL && !files.has(path)) await cache.delete(request);
  }
}

self.addEventListener("install", (e) => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("lawlite-") && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })()
  )
);

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request).then(
        (page) => {
          e.waitUntil(refresh().catch(() => {}));
          return page;
        },
        async () => (await caches.match(SHELL)) || Response.error()
      )
    );
  } else if (url.pathname === "/look.js") {
    e.respondWith(fetch(request).catch(async () => (await caches.match(request, { ignoreVary: true })) || Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Their names change whenever their contents do, so a saved copy is never out of date.
    e.respondWith(
      caches.match(url.pathname, { ignoreVary: true }).then(
        (saved) =>
          saved ||
          fetch(request).then((fresh) => {
            if (fresh.ok) {
              const copy = fresh.clone();
              e.waitUntil(caches.open(CACHE).then((c) => c.put(url.pathname, copy)));
            }
            return fresh;
          })
      )
    );
  }
});
