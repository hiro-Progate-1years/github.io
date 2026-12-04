// 花札こいこい — オフライン用 Service Worker
// ファイルを更新したら VERSION を上げると、次回起動時に新しい版へ切り替わります。
const VERSION = 'v6';
const CACHE = 'hanafuda-' + VERSION;
const FILES = [
  './',
  './index.html',
  './style.css',
  './fx.js',
  './game.js',
  './relay.js',
  './vendor/mqtt.min.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  ...Array.from({ length: 48 }, (_, i) => `./cards/${String(i).padStart(2, '0')}.webp`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hanafuda-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ネットワーク優先（最新版を取りに行き、失敗したらキャッシュ）
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
