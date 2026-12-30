import { describe, expect, it } from 'vitest';
import { crowns, passed, RANKED, rivalryOf, toThird } from '../src/game/arcade/records';
import { arcadeOf, HOUSE, MARKS } from '../src/game/arcade/purse';
import { bookArcadeErrands, ERRANDS } from '../src/game/extras/errands';
import { settle } from '../src/game/album/award';
import { defaultSave, type SaveV2 } from '../src/game/save/schema';
import { recordsText as recordsDe, recordTalk } from '../src/ui/texts/records';

const DAY = '2026-12-28';
const withBest = (best: Partial<Record<string, number>>): SaveV2 => {
  const save = defaultSave();
  save.arcade = { ...arcadeOf(save, DAY), best } as SaveV2['arcade'];
  return save;
};

describe('Bestenlisten der Spielhalle', () => {
  it('nennen, wen man gerade überholt hat', () => {
    expect(passed('weltraum', 0, 4199)).toEqual([]);
    expect(passed('weltraum', 0, 14000)).toEqual(['rex', 'heinz']);
    expect(passed('weltraum', 14000, 40000)).toEqual(['lotte', 'mia']);
    for (const id of RANKED) expect(passed(id, 0, Infinity), id).toHaveLength(HOUSE[id]?.length ?? 0);
  });

  it('zählen erste Plätze und den Weg unter die ersten drei', () => {
    expect(crowns(withBest({}))).toBe(0);
    expect(crowns(withBest({ weltraum: 32000, ping: 20000, block: 5 }))).toBe(2);
    for (const id of RANKED) expect(toThird(withBest({}), id)[1], id).toBeLessThanOrEqual(MARKS[id]?.[2] ?? 0);
  });

  it('geben den Gästen etwas zu sagen, vorn wie hinten', () => {
    for (const who of Object.keys(recordsDe.lines)) {
      expect(rivalryOf(withBest({}), who).ahead.length, who).toBeGreaterThan(0);
      const top = withBest(Object.fromEntries(RANKED.map((id) => [id, 1e8])));
      for (const save of [withBest({}), top]) for (let i = 0; i < 20; i += 1) {
        const line = recordTalk(save, who, () => i / 20);
        expect(line, who).toBeTruthy();
        expect(line).not.toMatch(/[{}]|undefined/);
        expect(line?.length, line ?? '').toBeLessThanOrEqual(64);
      }
      expect(recordsDe.passed(who), who).not.toBe('');
    }
    expect(recordTalk(withBest({}), 'willi')).toBeNull();
  });
});

describe('Aufträge am Spielautomaten', () => {
  it('zählen zu Ende gespielte Partien und zahlen einmal', () => {
    for (const errand of ERRANDS.filter(({ arcade }) => arcade)) {
      const save = defaultSave();
      save.errands = { open: [{ id: errand.id, n: 0 }], done: {} };
      const { coins } = save.wallet;
      let done = 0;
      for (let i = 0; i < errand.target; i += 1) done += RANKED.reduce((sum, id) => sum + (save.errands?.open.length ? bookArcadeErrands(save, id, 20000).length : 0), 0);
      expect(done, errand.id).toBe(1);
      expect(save.wallet.coins).toBe(coins + errand.coins);
      expect(save.errands.done[errand.from]).toBe(1);
    }
  });

  it('lassen andere Aufträge in Ruhe', () => {
    const save = defaultSave();
    save.errands = { open: [{ id: 'stammplatz', n: 4 }], done: {} };
    expect(bookArcadeErrands(save, 'faust', 99999)).toEqual([]);
    expect(save.errands.open).toEqual([{ id: 'stammplatz', n: 4 }]);
  });
});

describe('Andenken aus der Halle', () => {
  it('kommen von allein, sobald sie verdient sind', () => {
    const save = withBest({ weltraum: 40000, ping: 20000, faust: 60000 });
    const award = settle(save, DAY);
    expect(award?.coasters.filter((id) => id.startsWith('platz-')).sort()).toEqual(['platz-faust', 'platz-ping', 'platz-weltraum']);
    expect(award?.medals).toContain('platzhirsch');
  });
});
