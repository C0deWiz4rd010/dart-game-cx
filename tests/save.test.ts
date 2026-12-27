import { describe, expect, it, vi } from 'vitest';
import { migrateV1 } from '../src/game/save/migrateV1';
import { KEYS, SaveStore, type KeyValue } from '../src/game/save/SaveStore';
import { defaultSave, parseSave } from '../src/game/save/schema';

const memory = (init: Record<string, string> = {}): KeyValue & { map: Map<string, string> } => {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
};
const V1 = JSON.stringify({
  settings: { soundEnabled: false, vibrationEnabled: true, quality: 'high', sensitivity: 1.3, handedness: 'left', reducedMotion: true },
  dartConfig: { name: '  Blitz  ', barrelShape: 'torpedo', flightShape: 'delta', barrelColor: '#ABCDEF', tipColor: 'rot', weight: 28 },
  tutorialSeen: true,
  bestScores: { training: 60 }
});

describe('Übernahme alter Spielstände', () => {
  it('übernimmt Einstellungen und Aussehen, verwirft Bestwerte', () => {
    const save = migrateV1(JSON.parse(V1));
    expect(save.settings).toMatchObject({ sound: false, quality: 'auto', aimGain: 1, reducedMotion: 'on' });
    expect(save.owner).toMatchObject({ handedness: 'left', dart: { name: 'Blitz', barrelId: 'gutmuetig', flightShape: 'delta' } });
    expect(save.owner.dart.colors).toMatchObject({ barrel: '#abcdef', tip: '#bfc8cf' });
    expect(save).toMatchObject({ tutorialVersion: 1, bests: {} });
  });

  it('liefert für jeden Müll einen gültigen Stand', () => {
    for (const raw of [null, 5, 'x', [], {}, { settings: 3, dartConfig: null }]) {
      expect(parseSave(JSON.parse(JSON.stringify(migrateV1(raw))))).toEqual(defaultSave());
    }
  });
});

describe('Speicher', () => {
  it('ältere Stände ohne Musikschalter hören Musik, ein ausgeschalteter bleibt aus', () => {
    const old = JSON.parse(JSON.stringify(defaultSave()));
    delete old.settings.music;
    expect(parseSave(old)?.settings.music).toBe(true);
    old.settings.music = false;
    expect(parseSave(old)?.settings.music).toBe(false);
  });

  it('liest den alten Stand einmal ein und lässt ihn unverändert', () => {
    const kv = memory({ [KEYS.v1]: V1 });
    const store = new SaveStore(kv);
    expect(store.load()).toBe('ok');
    store.update((save) => void (save.owner.handedness = 'right'));
    const again = new SaveStore(kv);
    again.load();
    expect(again.data.owner.handedness).toBe('right');
    expect(kv.map.get(KEYS.v1)).toBe(V1);
  });

  it('liest und prüft den eigenen Stand nicht jedes Mal neu und schreibt am Stück nur einmal', () => {
    const kv = memory();
    let writes = 0;
    const store = new SaveStore({ ...kv, setItem: (key, value) => { writes += key === KEYS.main ? 1 : 0; kv.setItem(key, value); } });
    store.load();
    writes = 0;
    const parse = vi.spyOn(JSON, 'parse');
    store.update((save) => void (save.wallet.coins += 5));
    expect(parse).not.toHaveBeenCalled();
    parse.mockRestore();
    expect(writes).toBe(1);
    const result = store.batch(() => {
      store.update((save) => void (save.wallet.coins += 5));
      store.batch(() => store.update((save) => void (save.wallet.coins += 5)));
      return store.data.wallet.coins;
    });
    expect([result, writes, store.gained.coins]).toEqual([15, 2, 15]);
    expect(() => store.batch(() => { store.update((save) => void (save.wallet.coins += 1)); throw new Error('mittendrin'); })).toThrow('mittendrin');
    store.batch(() => undefined);
    expect(writes).toBe(3);
    const again = new SaveStore(kv);
    again.load();
    expect(again.data.wallet.coins).toBe(16);
  });

  it('beginnt am Stück mit dem Stand des anderen Tabs', () => {
    const kv = memory();
    const [mine, other] = [new SaveStore(kv), new SaveStore(kv)];
    mine.load();
    other.load();
    other.update((save) => void (save.wallet.coins += 100));
    mine.batch(() => mine.update((save) => void (save.wallet.coins += 5)));
    expect(mine.data.wallet.coins).toBe(105);
    expect(mine.gained.coins).toBe(5);
  });

  it('meldet einmal, wenn der Platz mitten im Spiel ausgeht, und speichert wieder, sobald es geht', () => {
    const kv = memory();
    let full = false;
    const store = new SaveStore({ ...kv, setItem: (key, value) => { if (full) throw new Error('voll'); kv.setItem(key, value); } });
    const lost = vi.fn();
    store.onLost = lost;
    store.load();
    full = true;
    expect(store.update((save) => void (save.wallet.coins = 7))).toBe('memoryOnly');
    store.update((save) => void (save.wallet.coins += 1));
    expect(lost).toHaveBeenCalledTimes(1);
    full = false;
    expect(store.update((save) => void (save.wallet.coins += 1))).toBe('ok');
    expect(JSON.parse(kv.map.get(KEYS.main) ?? '').wallet.coins).toBe(9);
  });

  it('Zurücksetzen holt den alten Stand nicht wieder', () => {
    const kv = memory({ [KEYS.v1]: V1 });
    const store = new SaveStore(kv);
    store.load();
    store.reset();
    kv.map.set(KEYS.main, '{kaputt');
    const again = new SaveStore(kv);
    expect(again.load()).toBe('restoredBackup');
    expect(again.data.owner.dart.name).toBe('Strike One');
    expect(kv.map.get(KEYS.corrupt)).toBe('{kaputt');
  });

  it('spielt ohne Speicher weiter', () => {
    const broken: KeyValue = {
      getItem: () => { throw new Error('gesperrt'); },
      setItem: () => { throw new Error('voll'); }
    };
    for (const kv of [broken, null]) {
      const store = new SaveStore(kv);
      expect(store.load()).toBe('memoryOnly');
      expect(store.update((save) => void (save.wallet.coins = 7))).toBe('memoryOnly');
      expect(store.data.wallet.coins).toBe(7);
    }
  });

  it('überschreibt keinen Stand einer neueren Version', () => {
    const newer = JSON.stringify({ version: 3, schatz: 1 });
    const kv = memory({ [KEYS.main]: newer });
    const store = new SaveStore(kv);
    expect(store.load()).toBe('newerVersion');
    store.update((save) => void (save.wallet.coins = 7));
    store.reset();
    expect(kv.map.get(KEYS.main)).toBe(newer);
  });

  it('ein zweiter Tab verliert nichts', () => {
    const kv = memory();
    const [a, b] = [new SaveStore(kv), new SaveStore(kv)];
    a.load();
    b.load();
    a.update((save) => void (save.wallet.coins = 10));
    a.update((save) => void (save.wallet.coins += 5));
    b.update((save) => void (save.settings.sound = false));
    expect(b.data).toMatchObject({ wallet: { coins: 15 }, settings: { sound: false } });
  });

  it('Zurücksetzen gilt auch für einen zweiten Tab, und ein neuerer Stand bleibt unberührt', () => {
    const kv = memory();
    const [a, b] = [new SaveStore(kv), new SaveStore(kv)];
    a.load();
    b.load();
    for (let i = 0; i < 5; i += 1) b.update((save) => void (save.wallet.coins += 100));
    a.reset();
    b.update((save) => void (save.settings.sound = false));
    expect(b.data).toMatchObject({ wallet: { coins: 0 }, settings: { sound: false } });
    const newer = JSON.stringify({ version: 3 });
    kv.map.set(KEYS.main, newer);
    expect(b.update((save) => void (save.wallet.coins = 1))).toBe('newerVersion');
    expect(a.reset()).toBe('newerVersion');
    expect(kv.map.get(KEYS.main)).toBe(newer);
  });

  it('prüft jedes Feld einzeln', () => {
    const raw = JSON.parse(JSON.stringify(defaultSave()));
    raw.settings.aimGain = 99;
    raw.settings.quality = 'ultra';
    raw.wallet.coins = 12;
    raw.owner.timingErrorsMs.touch = [1, 'x', 900, 5];
    raw.owner.name = '<b>Lena</b> mit sehr langem Namen';
    const save = parseSave(raw);
    expect(save).toMatchObject({ settings: { aimGain: 1.3, quality: 'auto' }, wallet: { coins: 12 } });
    expect(save?.owner.timingErrorsMs.touch).toEqual([1, 5]);
    expect(save?.owner.name).toHaveLength(14);
  });
});
