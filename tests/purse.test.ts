import { describe, expect, it } from 'vitest';
import { arcadeOf, bookHockey, bookPlay, buyRoll, canPlay, FREE_PER_DAY, HOUSE, insert, MARKS, parseArcade, ranking, ROLL, ticketsFor, TICKETS_PER_DAY, type ArcadeState } from '../src/game/arcade/purse';
import type { MachineId } from '../src/game/arcade/core';
import { defaultSave, parseSave } from '../src/game/save/schema';

const DAY = '2026-12-27';
const fresh = (): ArcadeState => arcadeOf({}, DAY);

describe('Marken und Lose der Spielhalle', () => {
  it('gibt jeden Tag drei Freispiele, danach kostet es Marken', () => {
    let state = fresh();
    for (let i = 0; i < FREE_PER_DAY; i += 1) state = insert(state)!;
    expect(insert(state)).toBeNull();
    expect(canPlay(state)).toBe(false);
    expect(canPlay(arcadeOf({ arcade: state }, '2026-12-28'))).toBe(true);
    expect(insert({ ...state, tokens: 2 })).toMatchObject({ tokens: 1, plays: FREE_PER_DAY + 1 });
  });

  it('verkauft Rollen nur gegen genug Münzen', () => {
    const save = defaultSave();
    save.wallet.coins = ROLL.coins + 4;
    expect(buyRoll(save, DAY)).toBe(true);
    expect(save.wallet.coins).toBe(4);
    expect(save.arcade?.tokens).toBe(ROLL.tokens);
    expect(buyRoll(save, DAY)).toBe(false);
    expect(save.wallet.coins).toBe(4);
  });

  it('zahlt nach Leistung, aber höchstens die Tagesmenge', () => {
    const [low, mid, high] = MARKS.weltraum!;
    expect([0, 1, low, mid, high].map((score) => ticketsFor('weltraum', score))).toEqual([0, 1, 3, 5, 8]);
    let state = fresh();
    for (let i = 0; i < 20; i += 1) state = bookPlay(state, 'weltraum', high).state;
    expect(state.tickets).toBe(TICKETS_PER_DAY);
    expect(bookPlay(state, 'weltraum', high).tickets).toBe(0);
    expect(bookPlay(arcadeOf({ arcade: state }, '2026-12-28'), 'weltraum', high).tickets).toBe(8);
  });

  it('merkt sich nur echte Rekorde, im leichten Modus keine', () => {
    const { state, isBest } = bookPlay(fresh(), 'block', 900);
    expect(isBest).toBe(true);
    expect(bookPlay(state, 'block', 900).isBest).toBe(false);
    expect(bookPlay(state, 'block', 9999, true)).toMatchObject({ isBest: false, state: { best: { block: 900 } } });
  });

  it('jede Bestenliste ist sortiert und zeigt einen selbst', () => {
    for (const id of Object.keys(HOUSE) as MachineId[]) {
      const list = ranking(id, 'Mara', 15000);
      expect(list.map(({ points }) => points)).toEqual([...list.map(({ points }) => points)].sort((a, b) => b - a));
      expect(list.filter(({ own }) => own)).toEqual([{ name: 'MARA', points: 15000, own: true }]);
    }
  });

  it('lässt am Lufthockeytisch nur der Reihe nach aufsteigen', () => {
    const first = bookHockey(fresh(), 'heinz');
    expect(first.hockey).toEqual({ foe: 'kalle', beaten: 1 });
    expect(bookHockey(first, 'heinz')).toBe(first);
    expect(bookHockey(first, 'duo')).toBe(first);
    expect(parseArcade(first)?.hockey).toEqual(first.hockey);
    // Wer in der Datei schummelt, spielt wieder gegen Heinz.
    expect(parseArcade({ ...first, hockey: { foe: 'lotte', beaten: 1 } })?.hockey).toEqual({ foe: 'heinz', beaten: 1 });
  });

  it('übersteht Speichern und kaputte Dateien', () => {
    const save = defaultSave();
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.arcade).toBeUndefined();
    save.arcade = { ...bookPlay(insert({ ...fresh(), tokens: 7 })!, 'faust', 7000).state, easy: true };
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.arcade).toEqual(save.arcade);
    expect(parseArcade({ tokens: -4, tickets: 'viele', best: { weltraum: NaN, geist: 5 }, day: 'gestern' })).toEqual({ tokens: 0, day: '', free: 0, won: 0, tickets: 0, best: {}, plays: 0 });
  });
});
