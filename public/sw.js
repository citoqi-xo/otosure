/**
 * Otosure ACV Inspeksi – Service Worker
 * Strategi: network-first HTML, cache-first static assets, background sync.
 */

const SW_VERSION = 'v1';
const SHELL_CACHE = `otosure-shell-${SW_VERSION}`;
const ASSET_CACHE = `otosure-assets-${SW_VERSION}`;

// URLs yang di-precache saat install
const SHELL_URLS = ['/', '/index.html'];

// ── Install ──────────────────────────────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: hapus cache lama ────────────────────────────────────────────────
self.addEventListener('activate', event => {
  const validCaches = new Set([SHELL_CACHE, ASSET_CACHE]);
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(keys.filter(k => !validCaches.has(k)).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// ── Fetch: tiered caching ────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Hanya handle GET dari origin yang sama
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Navigasi HTML → network-first, fallback ke cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            caches.open(SHELL_CACHE).then(c => c.put(request, response.clone()));
          }
          return response;
        })
        .catch(() =>
          caches.match('/index.html')
            .then(cached => cached || new Response('Aplikasi offline. Muat ulang saat terhubung.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }))
        )
    );
    return;
  }

  // Aset statis (JS, CSS, font, gambar) → cache-first
  if (/\.(js|css|woff2?|ttf|png|jpg|jpeg|svg|ico|webp)($|\?)/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            caches.open(ASSET_CACHE).then(c => c.put(request, response.clone()));
          }
          return response;
        }).catch(() => new Response('', { status: 503 }));
      })
    );
  }
});

// ── Background Sync ───────────────────────────────────────────────────────────
self.addEventListener('sync', event => {
  if (event.tag === 'sync-inspections') {
    event.waitUntil(broadcastTriggerSync());
  }
});

// Kirim pesan TRIGGER_SYNC ke semua tab yang terbuka
async function broadcastTriggerSync() {
  const allClients = await self.clients.matchAll({
    includeUncontrolled: true,
    type: 'window'
  });
  allClients.forEach(client => client.postMessage({ type: 'TRIGGER_SYNC' }));
}

// Saat SW menerima pesan SKIP_WAITING dari tab baru
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
