/* Offline shell: caches only this GitHub Pages app, never receipt/user data. */
const CACHE = 'rent-receipt-local-v21-admin-login-visibility';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './usage-config.js', './admin-notice.js', './system-status.js', './cloud-control.js', './admin-online.html', './account-auth.js'];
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
  // Network first for notices, cached version when offline; don't re-cache personal data.
  if (url.pathname === new URL('./admin-notice.js', SCOPE).pathname || url.pathname === new URL('./system-status.js', SCOPE).pathname || url.pathname === new URL('./account-auth.js', SCOPE).pathname) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      try {
        const response = await fetch(req, {cache:'no-store'});
        if (response.ok) { await cache.put(url.pathname.endsWith('system-status.js')?'./system-status.js':url.pathname.endsWith('account-auth.js')?'./account-auth.js':'./admin-notice.js', response.clone()); return response; }
      } catch (_) {}
      return (await cache.match(url.pathname.endsWith('system-status.js')?'./system-status.js':url.pathname.endsWith('account-auth.js')?'./account-auth.js':'./admin-notice.js')) || Response.error();
    }));
    return;
  }
  // Never serve cached index.html for the separate online admin page.
  if (url.pathname === new URL('./admin-online.html', SCOPE).pathname) {
    event.respondWith(fetch(req));
    return;
  }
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
