import { describe, expect, it } from 'vitest';
import { errandById } from '../src/game/extras/errands';
import type { SaveV2 } from '../src/game/save/schema';
import { dailyDeed, deedOf, movedOn, questsOf } from '../src/ui/hud/quests';

const save = (daily: Partial<NonNullable<SaveV2['daily']>> = {}): Pick<SaveV2, 'errands' | 'daily'> => ({
  errands: { open: [{ id: 'jahrgang', n: 4 }, { id: 'zapfhahn', n: 0 }], done: {} },
  daily: { day: '2026-12-27', goalId: 'triples', progress: 3, done: false, ...daily }
});

describe('Aufträge im Match', () => {
  it('zeigt die Aufträge und zuletzt das Tagesziel', () => {
    expect(questsOf(save(), { errands: true, daily: true }).map(({ id, n, target }) => [id, n, target])).toEqual([['jahrgang', 4, 6], ['zapfhahn', 0, 3], ['tag', 3, 8]]);
  });

  it('lässt weg, was gerade nicht zählt oder schon geschafft ist', () => {
    expect(questsOf(save(), { errands: false, daily: true }).map(({ id }) => id)).toEqual(['tag']);
    expect(questsOf(save({ done: true }), { errands: true, daily: true }).map(({ id }) => id)).toEqual(['jahrgang', 'zapfhahn']);
    expect(questsOf({ daily: null }, { errands: true, daily: true })).toEqual([]);
  });

  it('erkennt, welcher weitergekommen ist', () => {
    const before = questsOf(save(), { errands: true, daily: true });
    expect(movedOn(before, before)).toBeNull();
    expect(movedOn(before, questsOf(save({ progress: 4 }), { errands: true, daily: true }))?.id).toBe('tag');
    // Ein neuer Auftrag ist noch kein Fortschritt.
    expect(movedOn([], before)).toBeNull();
  });

  it('nennt auf dem großen Zettel Gast, Aufgabe und Lohn', () => {
    const errand = errandById('jahrgang');
    if (!errand) throw new Error('fehlt');
    expect(deedOf({ errand, coins: 70 })).toMatchObject({ who: 'heinz', coins: 70, title: expect.stringContaining('19') });
    expect(dailyDeed('triples', 40)).toEqual({ heading: 'Tagesziel geschafft!', title: 'Triff 8 Triples', coins: 40 });
  });
});
