// Bump the version whenever a file in the shell changes.
const prefix = 'zincir-' + self.registration.scope + '-';
const version = prefix + '11';
const shell = [
  'index.html','manifest.webmanifest','logo.svg','style.css','mobile.css','dashboard.css','themes.js','themes.css','duo.js','duo.css',
  'quotes.js','hand.js','app.js','cloud.js','pwa.js',
  'fonts/dm-sans-latin-ext-wght-normal.woff2','fonts/dm-sans-latin-wght-normal.woff2',
  'icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(shell.map(url => new Request(url, {cache:'reload'})))
  ));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== version)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === self.registration.scope ? shell[0] : url.href;
  if (!shell.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    return await cache.match(key) || fetch(event.request);
  })());
});
