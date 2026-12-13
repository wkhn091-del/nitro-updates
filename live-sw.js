/* Serves downloaded updates when present, otherwise the files already inside the app.
   Offline play keeps working: a missing network fetch falls back to the bundled file. */
const CACHE = 'nitro-live';

self.addEventListener('install', (e) => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/live-sw.js') || url.pathname.endsWith('/sw.js')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const path = url.pathname.replace(/^\//, '');
    const hit = await cache.match(req, { ignoreSearch: true })
      || await cache.match('./' + path)
      || await cache.match(path)
      || (path === '' || path.endsWith('/') ? await cache.match('./index.html') : null);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const idx = await cache.match('./index.html') || await cache.match('index.html') || await cache.match('/index.html');
      if (idx) return idx;
    }
    try {
      return await fetch(req);
    } catch (err) {
      return hit || Response.error();
    }
  })());
});
