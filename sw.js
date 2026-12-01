// Service worker: stores the app's files so it opens with no connection.
//
// When you change ANY file below, bump CACHE_VERSION so installed copies update.
// When you ADD a file under src/, add it to PRECACHE (npm test fails if you forget).

const CACHE_VERSION = 'weave-scanner-v21';

const PRECACHE = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'src/app/backup.js',
  'src/app/camera.js',
  'src/app/catalog.js',
  'src/app/explain.js',
  'src/app/diagrams.js',
  'src/app/download.js',
  'src/app/guide.js',
  'src/app/history.js',
  'src/app/icons.js',
  'src/app/identify.js',
  'src/app/loom.js',
  'src/app/main.js',
  'src/app/printsheet.js',
  'src/app/records.js',
  'src/app/render.js',
  'src/app/route.js',
  'src/app/sample.js',
  'src/app/source.js',
  'src/app/storage.js',
  'src/app/wifpreview.js',
  'src/app/zoom.js',
  'src/engine/analyze.js',
  'src/engine/angle.js',
  'src/engine/autoscale.js',
  'src/engine/consensus.js',
  'src/engine/crossings.js',
  'src/engine/draft.js',
  'src/engine/export.js',
  'src/engine/image.js',
  'src/engine/index.js',
  'src/engine/measure.js',
  'src/engine/period.js',
  'src/engine/quality.js',
  'src/engine/signal.js',
  'src/engine/synthetic.js',
  'src/engine/weaves.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches
      .match(event.request, { ignoreSearch: true })
      .then((cached) => cached ?? fetch(event.request))
      .catch(() => caches.match('index.html')),
  );
});
