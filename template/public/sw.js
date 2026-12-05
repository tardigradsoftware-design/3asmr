// ── Service worker: hızlı açılış + çevrimdışı kabuk ───────────────────────────
// Strateji:
//   • HTML/JS kabuğu  → network-first, düşerse cache (her zaman taze kod, çevrimdışı da açılır)
//   • scans/ (54 MB)  → cache-first (asla değişmez; kullanıcı bir kez indirir)
//   • ikon/manifest   → cache-first, arka planda tazelenir
// Sürümü artırınca eski önbellekler silinir.

const VERSION = "asmr-v1";
const SHELL = `${VERSION}-shell`;
const SCANS = `${VERSION}-scans`;
const ICONS = `${VERSION}-icons`;

const PRECACHE = ["./", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      // Precache best-effort: tek bir dosya 404 olsa bile kurulum bozulmasın.
      await Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
      self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, SCANS, ICONS]);
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

const isScan = (url) => /\/scans\//.test(url.pathname);
const isIcon = (url) => /\/(icons|fonts)\//.test(url.pathname) || /\.(png|woff2?|ttf|webmanifest)$/.test(url.pathname);
const isShell = (req, url) =>
  req.mode === "navigate" || /\.(html|js|css|json)$/.test(url.pathname) || url.pathname.endsWith("/");

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    // Gezinme isteğinde son çare: kabuk HTML'i
    if (req.mode === "navigate") {
      const shell = (await cache.match("./")) || (await cache.match("./index.html"));
      if (shell) return shell;
    }
    throw err;
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) {
    // Arka planda sessizce tazele (icons/fonts için)
    if (cacheName === ICONS) {
      fetch(req).then((res) => res.ok && cache.put(req, res.clone())).catch(() => {});
    }
    return hit;
  }
  const fresh = await fetch(req);
  if (fresh && fresh.ok) cache.put(req, fresh.clone());
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // dış istekler: dokunma

  if (isScan(url)) {
    event.respondWith(cacheFirst(req, SCANS));
    return;
  }
  if (isIcon(url) && !isShell(req, url)) {
    event.respondWith(cacheFirst(req, ICONS));
    return;
  }
  event.respondWith(networkFirst(req, SHELL));
});
