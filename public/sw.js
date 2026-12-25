const CACHE = 'maatu-v2';
const SHELL = ['./', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
// The files are the same for every request, so a saved copy counts whatever headers came with it.
const ANY = { ignoreVary: true };
const cacheable = (url) => url.origin === self.location.origin || FONT_HOSTS.includes(url.hostname);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('maatu-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page sends the files it loaded before this worker took control.
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data?.precache)) return;
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(
        e.data.precache
          .filter((u) => cacheable(new URL(u)))
          .map(async (u) => { if (!(await c.match(u, ANY))) await c.add(new Request(u, { mode: 'cors' })).catch(() => {}); }),
      )),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !cacheable(new URL(request.url))) return;
  if (request.mode === 'navigate') {
    // Newest version when online, saved version when not.
    e.respondWith(
      fetch(request)
        .then((r) => {
          if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); }
          return r;
        })
        .catch(() => caches.match('./', ANY)),
    );
    return;
  }
  e.respondWith(
    caches.match(request, ANY).then((hit) => hit || fetch(request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return r;
    })),
  );
});
