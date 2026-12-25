// Saves the whole site and every voice clip on the tablet, so it works without internet.
// sw.js answers from this cache.
const CACHE = 'mipiano-v1'; // same name as in sw.js

export async function saveForOffline() {
  await navigator.serviceWorker.ready;
  const cache = await caches.open(CACHE);
  const url = (path) => new URL(path, document.baseURI).href;
  const index = await (await fetch('voice/index.json')).json();
  const clips = new Set(Object.values(index).map((f) => url(`voice/${f}`)));
  const site = [
    ...['./', 'manifest.json', 'voice/index.json', 'icons/icon-192.png', 'icons/icon-512.png'].map(url),
    ...performance.getEntriesByType('resource').map((e) => e.name) // scripts and styles this page loaded
      .filter((u) => u.startsWith(url('./')) && !u.endsWith('.m4a')),
  ];
  const saved = new Set((await cache.keys()).map((r) => r.url));
  for (const u of new Set([...site, ...clips])) {
    if (!saved.has(u)) await cache.add(u).catch(() => {}); // offline now: the next visit goes on
  }
  // clips that are no longer used
  for (const u of saved) if (u.endsWith('.m4a') && !clips.has(u)) await cache.delete(u);
}
