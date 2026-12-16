const CACHE_NAME = "san-michele-v5";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./i18n.js",
  "./styles.css",
  "./manifest.json",
  "./img/michele_sfondo.jpg",
  "./img/michele_medaglietta.png",
  "./img/bkbutton.png",
  "./img/icon-192.png",
  "./img/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k.startsWith("san-michele-") && k !== CACHE_NAME);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Aggiornamento da una versione precedente: ricarica subito le pagine aperte
    if (old.length) {
      const pages = await self.clients.matchAll({ type: "window" });
      pages.forEach((page) => { page.navigate(page.url).catch(() => {}); });
    }
  })());
});

// Pagina, stile e codice: prima la rete (sempre aggiornati), poi la copia offline.
// Immagini e icone: prima la copia salvata.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const isImage = /\.(png|jpe?g|svg|webp|ico)$/i.test(new URL(req.url).pathname);
  event.respondWith(isImage ? cacheFirst(req) : networkFirst(event));
});

async function save(req, response) {
  if (response.status === 200) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(req, response);
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const response = await fetch(req);
  save(req, response.clone()).catch(() => {});
  return response;
}

async function networkFirst(event) {
  const req = event.request;
  const network = fetch(req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" }));
  event.waitUntil(network.then((r) => save(req, r.clone())).catch(() => {}));
  // Con rete assente o lenta (oltre 3 secondi) usa la copia salvata
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  const response = await Promise.race([network.catch(() => null), timeout]);
  if (response && response.ok) return response;
  const cached = (await caches.match(req, { ignoreSearch: true })) ||
    (req.mode === "navigate" ? await caches.match("./index.html") : null);
  return cached || response || network;
}
