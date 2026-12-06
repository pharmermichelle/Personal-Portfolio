const SHELL = 'retro-arcade-shell-install-v2';
const HUB = '/retro-game-hub.html';
const OFFLINE = '/arcade-app/offline.html';
const ASSETS = new Set([OFFLINE,
  '/arcade-app/pwa.css',
  '/arcade-app/icon-cap-192-v2.png',
  '/arcade-app/icon-cap-512-v2.png',
  '/arcade-app/icon-cap-maskable-v2.png',
  '/arcade-app/apple-cap-v2.png',
  '/arcade-app/shortcut-cap-v2.png',
  '/arcade-app/arcade-cap-v2.svg',
  '/arcade-app/favicon-cap-v2.png',
  '/arcade-app/favicon-cap-v2.ico',
]);
const arcadeRoute = path => [HUB, '/retro-player-profile.html', '/retro-leaderboards.html', '/arcade-floor.html', '/retro-arcade-feedback.html'].includes(path) || path.startsWith('/minigame/');
self.addEventListener('install', event => event.waitUntil(caches.open(SHELL).then(cache => cache.addAll([...ASSETS]))));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('retro-arcade-shell-') && key !== SHELL) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' && arcadeRoute(url.pathname)) {
    event.respondWith(fetch(req).catch(async () => (await caches.open(SHELL)).match(OFFLINE)));
  } else if (ASSETS.has(url.pathname) && !url.search) {
    event.respondWith((async () => (await (await caches.open(SHELL)).match(req)) || fetch(req))());
  }
});
self.addEventListener('message', event => {
  if (!event.source || !arcadeRoute(new URL(event.source.url).pathname)) return;
  if (event.data?.type === 'activate-update') event.waitUntil(self.skipWaiting());
});
