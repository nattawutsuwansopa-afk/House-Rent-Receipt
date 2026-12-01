/* Offline shell: caches only this GitHub Pages app, never receipt/user data. */
const CACHE = 'rent-receipt-local-v7-owner-log-connected';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './usage-config.js'];
const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys
      .filter(key => key.startsWith('rent-receipt-local-') && key !== CACHE)
      .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const isAppPage = req.mode === 'navigate' || url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html';
  if (isAppPage) {
    event.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match('./index.html');
        if (cached) return cached;
        try {
          const response = await fetch(req);
          if (response.ok) await cache.put('./index.html', response.clone());
          return response;
        } catch (err) {
          return Response.error();
        }
      })
    );
    return;
  }
  event.respondWith(caches.match(req).then(cached => cached || fetch(req)));
});
