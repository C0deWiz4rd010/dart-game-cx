import { describe, expect, it } from 'vitest';
import { KEYS, SaveStore, type KeyValue } from '../src/game/save/SaveStore';
import { defaultSave, type SaveV2 } from '../src/game/save/schema';
import { digestOf, onThisDevice, packSave, unpackSave } from '../src/game/save/transfer';

const memory = (limit = Infinity): KeyValue & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return {
    map, getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      if (value.length > limit) throw new Error('voll');
      map.set(key, value);
    }
  };
};
const rich = (): SaveV2 => {
  const save = defaultSave();
  save.wallet.coins = 1234;
  save.owner.name = 'Jörg „{1}“';
  save.career.beaten.heinz = 2;
  save.settings.sound = false;
  return save;
};

describe('Spielstand mitnehmen', () => {
  it('kommt unverändert an, auch mit Text drumherum', () => {
    const text = packSave(rich());
    for (const sent of [text, `\uFEFF${text}\r\n`, `Mein Stand:\n${text}\n-- gesendet vom Handy`]) expect(unpackSave(sent)).toEqual({ save: rich(), matches: [] });
    expect(unpackSave(packSave(rich(), [{ matchId: 'a' }]))).toEqual({ save: rich(), matches: [{ matchId: 'a' }] });
  });

  it('sagt, was nicht stimmt', () => {
    const text = packSave(rich());
    expect(unpackSave('  ')).toEqual({ problem: 'empty' });
    for (const other of ['Hallo', '{"version":2}', '[1]', '{"spiel":"schach","save":{}}', 'null']) expect(unpackSave(other), other).toEqual({ problem: 'foreign' });
    expect(unpackSave(text.slice(0, -40))).toEqual({ problem: 'broken' });
    expect(unpackSave('{"spiel":"dart-strike"}')).toEqual({ problem: 'broken' });
    expect(unpackSave(JSON.stringify({ spiel: 'dart-strike', save: { version: 3 } }))).toEqual({ problem: 'newer' });
  });

  it('nennt die Zahlen zum Vergleichen und lässt die Einstellungen des Geräts stehen', () => {
    expect(digestOf(rich())).toMatchObject({ coins: 1234, level: 1, medals: 0, tier: 'kneipe' });
    expect(onThisDevice(rich(), defaultSave()).settings.sound).toBe(true);
    expect(onThisDevice(rich(), defaultSave()).wallet.coins).toBe(1234);
  });
});

describe('Stand austauschen', () => {
  it('hebt den alten samt offenen Matches auf und holt ihn zurück', () => {
    const storage = memory();
    const store = new SaveStore(storage);
    store.load();
    store.update((save) => void (save.wallet.coins = 7));
    expect(store.previous).toBeNull();
    expect(store.replace(rich(), [{ matchId: 'a' }])).toBe('ok');
    expect(store.data.wallet.coins).toBe(1234);
    expect(store.previous?.save.wallet.coins).toBe(7);
    expect(store.previous?.matches).toEqual([{ matchId: 'a' }]);
    const old = store.previous;
    if (old) store.replace(old.save, []);
    expect(store.data.wallet.coins).toBe(7);
    expect(store.previous?.save.wallet.coins).toBe(1234);
    const again = new SaveStore(storage);
    again.load();
    expect(again.data.wallet.coins).toBe(7);
  });

  it('gewinnt gegen einen zweiten Tab mit älterem Stand', () => {
    const storage = memory();
    const [a, b] = [new SaveStore(storage), new SaveStore(storage)];
    a.load();
    b.load();
    for (let i = 0; i < 5; i += 1) b.update((save) => void (save.wallet.coins += 1));
    a.replace(rich(), []);
    b.update((save) => void (save.wallet.coins += 1));
    expect(b.data.wallet.coins).toBe(1235);
  });

  it('trennt den eigenen Verdienst von dem eines zweiten Tabs und holt dessen Stand', () => {
    const storage = memory();
    const [a, b] = [new SaveStore(storage), new SaveStore(storage)];
    a.load();
    a.update((save) => void (save.wallet.coins = 200));
    b.load();
    const start = a.gained.coins;
    b.update((save) => void (save.wallet.coins -= 120));
    a.update((save) => void (save.wallet.coins += 38));
    expect(a.data.wallet.coins).toBe(118);
    expect(a.gained.coins - start).toBe(38);
    expect(b.data.wallet.coins).toBe(80);
    b.refresh();
    expect(b.data.wallet.coins).toBe(118);
    expect(b.gained.coins).toBe(-120);
  });

  it('ändert nichts, wenn für den alten Stand kein Platz ist, und vergisst ihn beim Zurücksetzen', () => {
    const tight = new SaveStore(memory(10));
    tight.load();
    expect(tight.replace(rich(), [])).toBe('full');
    expect(tight.data.wallet.coins).toBe(0);
    const storage = memory();
    const store = new SaveStore(storage);
    store.load();
    store.replace(rich(), []);
    store.reset();
    expect(store.previous).toBeNull();
    expect(storage.map.get(KEYS.previous)).toBe('null');
  });
});
