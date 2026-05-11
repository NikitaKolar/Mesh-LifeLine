const APP_CACHE  = 'lifeline-app-v4';
const TILE_CACHE = 'lifeline-tiles-v1';

const APP_SHELL = [
  '/index.html', '/sos.html', '/map.html', '/resources.html',
  '/updates.html', '/gamification.html', '/early_warning.html',
  '/mesh_network.html', '/rescue.html', '/ai_priority.html',
  '/script.js', '/style.css',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.min.css',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(APP_CACHE).then(cache =>
      Promise.allSettled(APP_SHELL.map(u => cache.add(u).catch(()=>{})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== APP_CACHE && k !== TILE_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.hostname.includes('cartocdn.com') || url.hostname.includes('openstreetmap.org')) {
    e.respondWith(tileFirst(e.request)); return;
  }
  e.respondWith(cacheFirst(e.request));
});

async function tileFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res.ok) { const c = await caches.open(TILE_CACHE); c.put(req, res.clone()); }
    return res;
  } catch {
    return new Response(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
      { headers:{ 'Content-Type':'image/png' } }
    );
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res.ok) { const c = await caches.open(APP_CACHE); c.put(req, res.clone()); }
    return res;
  } catch {
    if (req.headers.get('accept')?.includes('text/html')) return caches.match('/index.html');
    return new Response('Offline', { status:503 });
  }
}