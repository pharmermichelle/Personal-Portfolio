// Cache only the application shell. User files never enter Cache Storage.
const cacheName = 'rambling-shell-v1';
const root = self.registration.scope;
const shell = ['index.html','styles.css','app.js','manifest.webmanifest','icon-192.png','icon-512.png']
  .map(file => new URL(file, root).href);
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(shell))
));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('rambling-shell-') && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') url.search = '';
  const key = url.href === root ? shell[0] : url.href;
  if (!shell.includes(key)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(key)) || fetch(request)));
});
