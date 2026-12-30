// Macht das Spiel offline spielbar. Beim Bauen setzt vite.config.ts hier jede Datei mit ihrem Fingerabdruck ein.
const FILES = self.__DATEIEN__;
const CACHE = 'dart-strike';
const HOME = 'index.html';

const scope = new URL('./', self.location.href).href;
/** Der Fingerabdruck gehört zum Schlüssel. Unveränderte Dateien bleiben so über Updates hinweg liegen. */
const keyOf = (path) => `${scope}${path}?h=${FILES[path]}`;
/** Ansager kommen erst, wenn man einen wählt. Danach bleiben sie wie alles andere liegen. */
const isLater = (path) => path.startsWith('assets/ansager/');
const isCode = (path) => /\.(html|js|css|webmanifest)$/.test(path);

const pathOf = (url) => {
  const clean = url.split(/[?#]/)[0];
  if (!clean.startsWith(scope)) return null;
  const path = decodeURI(clean.slice(scope.length)) || HOME;
  return Object.prototype.hasOwnProperty.call(FILES, path) ? path : null;
};

/** Legt eine Antwort ab, wenn sie zu dieser Fassung gehört. */
const keep = async (cache, path, response) => {
  const sum = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  const print = [...new Uint8Array(sum)].slice(0, 5).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  if (print !== FILES[path]) return false;
  await cache.put(keyOf(path), response);
  return true;
};

const store = async (cache, path) => {
  if (await cache.match(keyOf(path))) return;
  // Zuerst aus dem Zwischenspeicher des Browsers, der Start hat das meiste schon geladen. Liegt dort noch die alte Datei, hilft nur das Netz.
  for (const mode of ['default', 'reload']) {
    const response = await fetch(scope + path, { cache: mode });
    if (response.status !== 200) throw new Error(`${path}: ${response.status}`);
    if (await keep(cache, path, response)) return;
  }
  throw new Error(`${path}: andere Fassung`);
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

/** Ist der Speicher voll oder gesperrt, kommt die Datei eben jedes Mal aus dem Netz. */
const answer = async (event, path) => {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = await cache?.match(keyOf(path)).catch(() => undefined);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (cache && response.status === 200) event.waitUntil(keep(cache, path, response.clone()).catch(() => undefined));
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const path = request.mode === 'navigate' && request.url.startsWith(scope) ? HOME : pathOf(request.url);
  if (path) event.respondWith(answer(event, path));
});

/** Deutsche und englische Schilder liegen doppelt da. Vorgeladen wird nur, was die Sprache braucht. */
const ENGLISH = 'assets/en/';
const isOther = (path, english) => (english ? path.startsWith('assets/') && Object.prototype.hasOwnProperty.call(FILES, ENGLISH + path.slice(7)) : path.startsWith(ENGLISH));

/** Zählt die Durchgänge. Ein neuer oder ein Halt beendet den alten nach der laufenden Datei. */
let round = 0;

/** Modelle und Bilder nacheinander nachladen, damit das Spiel davon nichts merkt. */
const fill = async (tell, english) => {
  const mine = (round += 1);
  const cache = await caches.open(CACHE);
  const paths = Object.keys(FILES).filter((path) => !isLater(path) && !isOther(path, english));
  const missing = [];
  for (const path of paths) if (!(await cache.match(keyOf(path)))) missing.push(path);
  let ready = paths.length - missing.length;
  let step = Math.floor((ready / paths.length) * 10);
  tell({ bereit: ready / paths.length });
  for (const path of missing) {
    if (mine !== round) return;
    const error = await store(cache, path).then(() => void (ready += 1), (reason) => reason);
    // Jede weitere Datei käme umsonst.
    if (error?.name === 'QuotaExceededError') return;
    // Höchstens zehn Meldungen, damit das Menü nicht ständig neu entsteht.
    const now = Math.floor((ready / paths.length) * 10);
    if (now !== step) tell({ bereit: ready / paths.length });
    step = now;
  }
};

self.addEventListener('message', (event) => {
  if (event.data === 'uebernehmen') self.skipWaiting();
  if (event.data === 'anhalten') round += 1;
  if (/^auffuellen/.test(event.data)) event.waitUntil(fill((stand) => event.source?.postMessage(stand), event.data === 'auffuellen-en'));
});
