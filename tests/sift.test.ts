import { describe, expect, it } from 'vitest';
import { DART_SETS } from '../src/game/darts/catalogue';
import { SIFTS, siftBy, siftValue } from '../src/game/rpg/sift';
import { defaultSave } from '../src/game/save/schema';

const save = defaultSave();
const same = <T>(x: T): T => x;

describe('Pfeile ordnen', () => {
  it('lässt ohne Wahl alles, wie es war', () => expect(siftBy(DART_SETS, same, save, null)).toEqual(DART_SETS));

  it('stellt den besten Wert nach vorn und verliert kein Set', () => {
    for (const by of SIFTS) {
      const list = siftBy(DART_SETS, same, save, by);
      expect(new Set(list).size).toBe(DART_SETS.length);
      const values = list.map((set) => siftValue(save, set, by));
      expect(values).toEqual([...values].sort((a, b) => (by === 'light' ? a - b : b - a)));
    }
  });

  it('behält bei Gleichstand die gewohnte Reihenfolge', () => {
    const list = siftBy(DART_SETS, same, save, 'heavy');
    for (let i = 1; i < list.length; i += 1) if (list[i].stats.weightG === list[i - 1].stats.weightG) expect(DART_SETS.indexOf(list[i])).toBeGreaterThan(DART_SETS.indexOf(list[i - 1]));
  });
});
