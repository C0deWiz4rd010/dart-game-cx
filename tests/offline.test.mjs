import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
const BASE = 'https://spiel.test/dart/';

/** Startet die Datei wie ein Browser. `net` zählt die Abrufe, `saved` überlebt Updates. */
const boot = (files, saved, net) => {
  const on = {};
  const cache = {
    match: async (key) => saved.get(key),
    put: async (key, response) => void saved.set(key, response),
    keys: async () => [...saved.keys()].map((url) => ({ url })),
    delete: async ({ url }) => saved.delete(url)
  };
  const self = { __DATEIEN__: files, location: { href: `${BASE}sw.js` }, addEventListener: (name, run) => (on[name] = run), clients: { claim: async () => undefined }, skipWaiting: () => (self.skipped = true) };
  const fetch = async (request) => {
    const url = typeof request === 'string' ? request : request.url;
    net.push(url.replace(BASE, ''));
    if (net.offline) throw new Error('kein Netz');
    return { ok: true, status: 200, url, clone: () => ({ ok: true, status: 200, url }) };
  };
  runInNewContext(source, { self, caches: { open: async () => cache }, fetch, URL, Set, Promise, Object, decodeURI, Error });
  const wait = async (name, extra = {}) => {
    let work;
    on[name]({ ...extra, waitUntil: (promise) => (work = promise), respondWith: (promise) => (work = promise) });
    return work;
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
    expect([...saved.keys()].sort()).toEqual([`${BASE}assets/room/kneipe.glb?h=c1`, `${BASE}assets/spiel-2.js?h=b2`, `${BASE}index.html?h=a2`]);
  });

  it('übernimmt nur auf Wunsch und mischt sich bei Fremdem nicht ein', async () => {
    const worker = boot(V1, saved, net);
    expect(worker.self.skipped).toBeUndefined();
    await worker.wait('message', { data: 'uebernehmen' });
    expect(worker.self.skipped).toBe(true);
    expect(await worker.get('unbekannt.txt')).toBeUndefined();
    expect(await worker.wait('fetch', { request: { method: 'POST', mode: 'cors', url: `${BASE}index.html` } })).toBeUndefined();
  });
});
