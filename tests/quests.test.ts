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

  it('die Stempelkarte zählt ihre Felder einzeln auf, offene zuerst, und nennt, was fehlt', () => {
    const goals = { day: '2026-12-27', today: [], week: '2026-W52', full: 0, card: [{ id: 'w-doppel', n: 30 }, { id: 'w-finish', n: 2 }, { id: 'w-siege', n: 5 }, { id: 'w-beide', n: 1, seen: ['steel'] }, { id: 'w-tage', n: 4 }] };
    const [card] = questsOf({ daily: null, goals }, { errands: true, daily: false });
    expect([card.n, card.target]).toEqual([2, 5]);
    expect(card.parts?.map(({ title, n, target }) => [title, n, target])).toEqual([['Gewinne 6 Matches', 5, 6], ['Gewinne an Scheibe und Automat', 1, 2], ['Checke 8-mal aus', 2, 8], ['Triff 30 Doppel', 30, 30], ['Spiele an 4 Tagen', 4, 4]]);
    expect(card.parts?.map(({ missing }) => missing)).toEqual(['', 'Es fehlt: Automat', '', '', '']);
    const round = questsOf({ daily: null, goals: { ...goals, card: [{ id: 'w-runde', n: 18, seen: Array.from({ length: 18 }, (_, i) => String(i + 1)) }] } }, { errands: true, daily: false })[0];
    expect(round.parts?.[0].missing).toBe('Es fehlt: 19, 20');
  });
});
