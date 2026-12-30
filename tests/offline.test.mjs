import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
const BASE = 'https://spiel.test/dart/';

const print = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);
const listOf = (server) => Object.fromEntries(Object.entries(server).map(([path, text]) => [path, print(text)]));
const answerOf = (url, text) => ({ ok: true, status: 200, url, text, arrayBuffer: async () => new TextEncoder().encode(text).buffer, clone: () => answerOf(url, text) });

/** Startet die Datei wie ein Browser. `net` zählt die Abrufe, `saved` überlebt Updates, `net.stale` liegt veraltet im Browserspeicher. */
const boot = (server, saved, net) => {
  const files = listOf(server);
  const on = {};
  const cache = {
    match: async (key) => saved.get(key),
    put: async (key, response) => {
      if (net.full) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
      saved.set(key, response);
    },
    keys: async () => [...saved.keys()].map((url) => ({ url })),
    delete: async ({ url }) => saved.delete(url)
  };
  const self = { __DATEIEN__: files, location: { href: `${BASE}sw.js` }, addEventListener: (name, run) => (on[name] = run), clients: { claim: async () => undefined }, skipWaiting: () => (self.skipped = true) };
  const fetch = async (request, { cache: mode } = {}) => {
    const url = typeof request === 'string' ? request : request.url;
    net.push(url.replace(BASE, ''));
    if (net.offline) throw new Error('kein Netz');
    const path = url.replace(BASE, '').split('?')[0] || 'index.html';
    return answerOf(url, (mode !== 'reload' && net.stale?.[path]) || server[path]);
  };
  runInNewContext(source, { self, caches: { open: async () => cache }, fetch, URL, Set, Uint8Array, crypto: globalThis.crypto, Promise, Object, decodeURI, Error });
  const wait = async (name, extra = {}) => {
    const works = [];
    let reply;
    on[name]({ ...extra, waitUntil: (promise) => void works.push(promise), respondWith: (promise) => (reply = promise) });
    const result = await reply;
    await Promise.all(works);
    return result;
  };
  return { self, wait, get: (path, mode = 'no-cors') => wait('fetch', { request: { method: 'GET', mode, url: BASE + path } }) };
};

const V1 = { 'index.html': 'a1', 'assets/spiel-1.js': 'b1', 'assets/room/kneipe.glb': 'c1' };
const V2 = { 'index.html': 'a2', 'assets/spiel-2.js': 'b2', 'assets/room/kneipe.glb': 'c1' };

describe('Offline-Spiel', () => {
  let saved;
  let net;
  beforeEach(() => {
    saved = new Map();
    net = [];
  });

  it('lädt beim Einrichten nur den Code, den Rest erst auf Zuruf', async () => {
    const worker = boot(V1, saved, net);
    await worker.wait('install');
    expect([...net].sort()).toEqual(['assets/spiel-1.js', 'index.html']);
    await worker.wait('message', { data: 'auffuellen' });
    expect(net).toHaveLength(3);
    const told = [];
    await worker.wait('message', { data: 'auffuellen', source: { postMessage: (stand) => told.push(stand.bereit) } });
    expect(told[told.length - 1]).toBe(1);
  });

  it('lädt Schilder nur in der eigenen Sprache vor', async () => {
    const both = { ...V1, 'assets/en/room/kneipe.glb': 'd1' };
    await boot(both, saved, net).wait('message', { data: 'auffuellen' });
    expect(net).not.toContain('assets/en/room/kneipe.glb');
    expect(net).toContain('assets/room/kneipe.glb');
    saved.clear();
    net.length = 0;
    await boot(both, saved, net).wait('message', { data: 'auffuellen-en' });
    expect(net).toContain('assets/en/room/kneipe.glb');
    expect(net).not.toContain('assets/room/kneipe.glb');
  });

  it('antwortet ohne Netz, auch auf Adressen mit Zusätzen', async () => {
    const worker = boot(V1, saved, net);
    await worker.wait('install');
    await worker.get('assets/room/kneipe.glb');
    net.offline = true;
    expect((await worker.get('?debug', 'navigate')).url).toBe(`${BASE}index.html`);
    expect((await worker.get('assets/room/kneipe.glb')).ok).toBe(true);
  });

  it('ein Update behält unveränderte Dateien und räumt alte weg', async () => {
    const old = boot(V1, saved, net);
    await old.wait('install');
    await old.wait('message', { data: 'auffuellen' });
    net.length = 0;
    const next = boot(V2, saved, net);
    await next.wait('install');
    // Bis zur Übernahme spielt die alte Fassung unverändert weiter.
    expect((await old.get('', 'navigate')).ok).toBe(true);
    expect([...net].sort()).toEqual(['assets/spiel-2.js', 'index.html']);
    await next.wait('activate');
    expect([...saved.keys()].sort()).toEqual(['assets/room/kneipe.glb', 'assets/spiel-2.js', 'index.html'].map((path) => `${BASE}${path}?h=${print(V2[path])}`));
  });

  it('nimmt, was der Browser schon hat, aber nie eine veraltete Datei', async () => {
    net.stale = { 'index.html': 'a0' };
    const worker = boot(V1, saved, net);
    await worker.wait('install');
    expect([...net].sort()).toEqual(['assets/spiel-1.js', 'index.html', 'index.html']);
    expect((await worker.get('', 'navigate')).text).toBe('a1');
    net.stale = { 'assets/room/kneipe.glb': 'c0' };
    await worker.get('assets/room/kneipe.glb');
    expect(saved.size).toBe(2);
  });

  it('richtet sich nicht ein, solange der Server noch die alte Fassung ausliefert', async () => {
    const worker = boot({ ...V2, 'index.html': 'a1' }, saved, net);
    worker.self.__DATEIEN__['index.html'] = print('a2');
    await expect(worker.wait('install')).rejects.toThrow('andere Fassung');
  });

  it('voller Speicher stört das Spiel nicht und beendet das Nachladen', async () => {
    const worker = boot(V1, saved, net);
    await worker.wait('install');
    net.full = true;
    net.length = 0;
    expect((await worker.get('assets/room/kneipe.glb')).ok).toBe(true);
    const more = boot({ ...V1, 'b.png': '1', 'c.png': '2' }, saved, net);
    net.length = 0;
    await more.wait('message', { data: 'auffuellen' });
    expect(net).toHaveLength(1);
  });

  it('meldet nur einmal, wenn längst alles da ist', async () => {
    const worker = boot(V1, saved, net);
    await worker.wait('message', { data: 'auffuellen' });
    const told = [];
    await worker.wait('message', { data: 'auffuellen', source: { postMessage: (stand) => told.push(stand.bereit) } });
    expect(told).toEqual([1]);
  });

  it('hält das Nachladen im Match an und macht danach weiter', async () => {
    const worker = boot({ ...V1, 'b.png': '1', 'c.png': '2' }, saved, net);
    const first = worker.wait('message', { data: 'auffuellen' });
    await worker.wait('message', { data: 'anhalten' });
    await first;
    expect(net.length).toBeLessThan(2);
    await worker.wait('message', { data: 'auffuellen' });
    expect(saved.size).toBe(5);
  });

  it('übernimmt nur auf Wunsch und mischt sich bei Fremdem nicht ein', async () => {
    const worker = boot(V1, saved, net);
    expect(worker.self.skipped).toBeUndefined();
    await worker.wait('message', { data: 'uebernehmen' });
    expect(worker.self.skipped).toBe(true);
    expect(await worker.get('unbekannt.txt')).toBeUndefined();
    expect(await worker.wait('fetch', { request: { method: 'POST', mode: 'cors', url: `${BASE}index.html` } })).toBeUndefined();
  });

  it('lädt Ansager nicht auf Vorrat, behält aber den gehörten', async () => {
    const server = { ...V1, 'assets/ansager/arena.mp3': 'x1', 'assets/ansager/donner.mp3': 'y1' };
    const worker = boot(server, saved, net);
    const said = [];
    await worker.wait('message', { data: 'auffuellen', source: { postMessage: (stand) => said.push(stand) } });
    expect(net.some((path) => path.includes('ansager'))).toBe(false);
    expect(said.at(-1)).toEqual({ bereit: 1 });
    await worker.get('assets/ansager/arena.mp3');
    net.offline = true;
    expect((await worker.get('assets/ansager/arena.mp3')).text).toBe('x1');
  });
});
