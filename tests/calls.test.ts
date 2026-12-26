import { describe, expect, it } from 'vitest';
import { callOf, pubGuests, pubNews } from '../src/game/career/calls';
import { nextUp, startCup } from '../src/game/career/career';
import { LEAGUE, MACHINE } from '../src/game/career/league';
import { accept, errandsOf } from '../src/game/extras/errands';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { defaultChoice, parseChoice } from '../src/game/save/setupChoice';

describe('Wer etwas von einem will', () => {
  it('zeigt das Karriere-Match nur, bis es gewonnen ist', () => {
    const save = defaultSave();
    expect(callOf(save, 'kneipe', 'heinz')?.match?.opponent.id).toBe('heinz');
    expect(callOf(save, 'kneipe', 'bruno')?.match).toBeNull();
    save.career.beaten.heinz = 1;
    expect(callOf(save, 'kneipe', 'heinz')?.match).toBeNull();
    expect(nextUp(save.career)?.opponent.id).toBe('mia');
  });

  it('zeigt Aufträge frei, laufend und nicht mehr, wenn schon drei offen sind', () => {
    const save = defaultSave();
    expect(callOf(save, 'kneipe', 'heinz')?.errand?.n).toBeNull();
    for (const who of ['heinz', 'mia', 'kalle']) save.errands = accept(save, who);
    expect(callOf(save, 'kneipe', 'heinz')?.errand?.n).toBe(0);
    expect(errandsOf(save).open).toHaveLength(3);
    expect(callOf(save, 'kneipe', 'bruno')).toBeNull();
    expect(callOf(save, 'kneipe', 'tafel')).toBeNull();
  });

  it('nennt in Halle und Spielhalle den nächsten Gegner dort', () => {
    const save = defaultSave();
    expect(callOf(save, 'spielhalle', 'heinz')?.league?.id).toBe('heinz');
    save.career.league = Object.fromEntries(LEAGUE.filter(({ rivalId }) => rivalId !== MACHINE).map(({ id }) => [id, 1]));
    expect(callOf(save, 'spielhalle', 'strikeomat')?.league?.rivalId).toBe(MACHINE);
    save.career = startCup({ ...save.career, tier: 'stadt', beaten: { heinz: 1, mia: 1, kalle: 1, bruno: 1, selma: 1 } });
    const next = nextUp(save.career);
    expect(next?.kind).toBe('cup');
    expect(callOf(save, 'halle', next?.opponent.baseId as 'heinz')?.match?.id).toBe(next?.id);
  });

  it('sagt der Startseite dasselbe, was in der Kneipe wartet', () => {
    const save = defaultSave();
    const all = ['kalle' as const, ...pubGuests(save)];
    expect(pubNews(save, all).match?.opponent.id).toBe('heinz');
    // Kalle bietet Neulingen erst das Tutorial an.
    expect(pubNews(save, all).errands).toBe(all.length - 1);
    save.tutorialVersion = 2;
    expect(pubNews(save, all).errands).toBe(all.length);
    expect(pubNews(save, all.slice(0, 3)).errands).toBe(3);
    expect(pubGuests(save)[0]).toBe('heinz');
  });
});

describe('Letzte Auswahl', () => {
  it('übersteht das Speichern und kaputte Felder', () => {
    const choice = { ...defaultChoice(), opponent: 'mia', start: 501 as const, out: 'double' as const, legs: 3, strength: -10 };
    choice.arcade.crew = { kind: 'people', rivals: ['heinz', 'lotte'], people: 4 };
    expect(parseSave(JSON.parse(JSON.stringify({ ...defaultSave(), setup: choice })))?.setup).toEqual(choice);
    for (const raw of [undefined, null, 5, [], { opponent: 'wer', start: 7, legs: -1, arcade: { crew: { rivals: ['x', 3] } } }]) expect(parseChoice(raw)).toEqual(defaultChoice());
    expect(parseSave(JSON.parse(JSON.stringify(defaultSave())))).not.toHaveProperty('setup');
  });
});
