// Macht das Spiel offline spielbar. Beim Bauen setzt vite.config.ts hier jede Datei mit ihrem Fingerabdruck ein.
const FILES = self.__DATEIEN__;
const CACHE = 'dart-strike';
const HOME = 'index.html';

const scope = new URL('./', self.location.href).href;
/** Der Fingerabdruck gehört zum Schlüssel. Unveränderte Dateien bleiben so über Updates hinweg liegen. */
const keyOf = (path) => `${scope}${path}?h=${FILES[path]}`;
const isCode = (path) => /\.(html|js|css|webmanifest)$/.test(path);

const pathOf = (url) => {
  const clean = url.split(/[?#]/)[0];
  if (!clean.startsWith(scope)) return null;
  const path = decodeURI(clean.slice(scope.length)) || HOME;
  return Object.prototype.hasOwnProperty.call(FILES, path) ? path : null;
};

const store = async (cache, path) => {
  if (await cache.match(keyOf(path))) return;
  // Am Zwischenspeicher des Browsers vorbei, sonst käme nach einem Update noch die alte Datei.
  const response = await fetch(scope + path, { cache: 'reload' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  await cache.put(keyOf(path), response);
};

// Erst mit vollständigem Code gilt die neue Fassung als eingerichtet.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(Object.keys(FILES).filter(isCode).map((path) => store(cache, path)))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const wanted = new Set(Object.keys(FILES).map(keyOf));
      await Promise.all((await cache.keys()).filter(({ url }) => !wanted.has(url)).map((request) => cache.delete(request)));
      await self.clients.claim();
    })()
  );
});

const answer = async (request, path) => {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(keyOf(path));
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) await cache.put(keyOf(path), response.clone());
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const path = request.mode === 'navigate' && request.url.startsWith(scope) ? HOME : pathOf(request.url);
  if (path) event.respondWith(answer(request, path));
});

/** Modelle und Bilder nacheinander nachladen, damit das Spiel davon nichts merkt. */
const fill = async () => {
  const cache = await caches.open(CACHE);
  for (const path of Object.keys(FILES)) await store(cache, path).catch(() => undefined);
};

self.addEventListener('message', (event) => {
  if (event.data === 'uebernehmen') self.skipWaiting();
  if (event.data === 'auffuellen') event.waitUntil(fill());
});
