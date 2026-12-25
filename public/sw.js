// Pages and scripts: network first, falling back to the saved copy.
// Voice clips: saved copy first (a clip's name changes whenever its audio does).
// js/offline.js fills this cache on the first visit.
const CACHE = 'mipiano-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.endsWith('.m4a')) return e.respondWith(clip(e.request));
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});

// Audio players ask for byte ranges, and a partial answer can't be saved: always save the whole clip
// and cut the piece they want from it.
async function clip(request) {
  let res = await caches.match(request.url);
  if (!res) {
    res = await fetch(request.url);
    if (res.status !== 200) return res;
    const cache = await caches.open(CACHE);
    await cache.put(request.url, res.clone());
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!range) return res;
  const blob = await res.blob();
  const from = Number(range[1]);
  const to = Math.min(range[2] ? Number(range[2]) : Infinity, blob.size - 1);
  return new Response(blob.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mp4',
      'Content-Range': `bytes ${from}-${to}/${blob.size}`,
      'Content-Length': String(to - from + 1),
    },
  });
}
