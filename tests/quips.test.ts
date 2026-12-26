import { describe, expect, it } from 'vitest';
import { OCCASIONS, QuipPicker, occasionOf, quipMs } from '../src/game/ai/quips';
import { ARCADE_RIVALS, RIVALS } from '../src/game/ai/roster';
import { CUP_GUESTS } from '../src/game/career/ladder';
import { quips } from '../src/ui/texts/quips.de';

describe('Sprüche', () => {
  it('hat jeder Gegner zu jedem Anlass, und keiner steht doppelt', () => {
    const ids = [...[...RIVALS, ...ARCADE_RIVALS].map(({ id }) => id), ...CUP_GUESTS];
    expect(Object.keys(quips).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      for (const occasion of OCCASIONS) expect(quips[id][occasion].length, `${id} ${occasion}`).toBeGreaterThanOrEqual(2);
      const all = Object.values(quips[id]).flat();
      expect(new Set(all).size, id).toBe(all.length);
      expect(Math.max(...all.map((text) => text.length)), id).toBeLessThanOrEqual(48);
    }
  });

  it('kommen bei gleichem Seed gleich, selten und nie zweimal', () => {
    const run = (seed: number): (string | null)[] => {
      const picker = new QuipPicker(seed);
      return Array.from({ length: 60 }, (_, visit) => {
        const occasion = visit % 2 ? 'good' : 'youBad';
        const choice = picker.pick(occasion, visit, 2);
        return choice === null ? null : `${occasion}:${choice}`;
      });
    };
    expect(run(5)).toEqual(run(5));
    for (const seed of [1, 2, 3, 4, 5]) {
      const said = run(seed).filter((entry) => entry !== null);
      expect(new Set(said).size).toBe(said.length);
      const visits = run(seed).flatMap((entry, i) => (entry === null ? [] : [i]));
      for (let i = 1; i < visits.length; i += 1) expect(visits[i] - visits[i - 1]).toBeGreaterThanOrEqual(3);
    }
  });

  it('gibt es zu Anfang und Ende immer', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const picker = new QuipPicker(seed);
      expect(picker.pick('greet', 0, 2)).not.toBeNull();
      expect(picker.pick('win', 1, 2)).not.toBeNull();
    }
  });

  it('richten sich nach der Aufnahme', () => {
    expect(occasionOf({ score: 140, bust: false, won: false }, true)).toBe('good');
    expect(occasionOf({ score: 140, bust: false, won: false }, false)).toBe('youGood');
    expect(occasionOf({ score: 60, bust: true, won: false }, false)).toBe('youBust');
    expect(occasionOf({ score: 45, bust: false, won: false }, true)).toBeNull();
    expect(quipMs('Hm.')).toBeLessThan(quipMs('Statistisch war das fällig.'));
  });
});
