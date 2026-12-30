import { describe, expect, it } from 'vitest';
import { bookRecord } from '../src/game/career/career';
import { NUMBERS, RANK_COINS, addFieldDart, allFields, doubleAdvice, emptyFields, masteryOf, mergeFields, parseFieldBook, quoteOf, rankCoins, rankUps, ranksOf, topRanks, type FieldStats } from '../src/game/career/fieldStats';
import { startRecorder } from '../src/game/career/stats';
import { STEEL, fieldById } from '../src/game/rules/board';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { leftOf, meantPoint, type ThrowBreakdown } from '../src/game/throw/resolveThrow';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { HEAT, heatOf } from '../src/ui/screens/hitMap';

const dart = (aim: string, hit: string, kind: 'stuck' | 'bounce' | 'off' = 'stuck'): SettledThrow => ({
  aim: STEEL.aimPoint(aim),
  settled: { kind, field: fieldById(hit), score: 0, point: STEEL.aimPoint(hit) },
  flightMs: 300,
  breakdown: null
});
const after = (...darts: SettledThrow[]): FieldStats => darts.reduce((stats, one) => addFieldDart(stats, one), emptyFields());
const times = (n: number, one: SettledThrow): SettledThrow[] => Array.from({ length: n }, () => one);

describe('Trefferkarte', () => {
  it('zählt Treffer je Feld und nur gezielte Doppel für die Quote', () => {
    const stats = after(dart('D16', 'D16'), dart('D16', 'S16'), dart('D16', 'D16', 'bounce'), dart('T20', 'D16'), dart('D25', 'S25'), dart('T20', 'MISS', 'off'));
    expect(stats.hits).toEqual({ D16: 2, S16: 1, S25: 1 });
    expect(quoteOf(stats, 16)).toEqual({ number: 16, made: 1, aimed: 3, share: 1 / 3 });
    expect(quoteOf(stats, 25)).toMatchObject({ made: 0, aimed: 1 });
    expect(quoteOf(stats, 7).share).toBe(0);
  });

  it('rechnet einen sauber gehaltenen Dart dem Ziel zu, nicht dem Gegenhalten', () => {
    const from = STEEL.aimPoint('D20');
    const sway = { x: 4, y: 9 };
    const aim = { x: from.x - sway.x, y: from.y - sway.y };
    expect(STEEL.fieldAt(aim).id).not.toBe('D20');
    const breakdown = { swayMm: sway, leftMm: leftOf({ aim, from, swayShown: sway }) } as ThrowBreakdown;
    const held = { ...dart('D20', 'D20'), aim, breakdown };
    expect(meantPoint(aim, breakdown)).toEqual(from);
    expect(quoteOf(after(held), 20)).toMatchObject({ made: 1, aimed: 1 });
    // Wer wirklich neu zielt, meint das neue Ziel.
    const moved = STEEL.aimPoint('D16');
    expect(meantPoint(moved, { swayMm: sway, leftMm: leftOf({ aim: moved, from, swayShown: sway }) })).toEqual(moved);
  });

  it('rät erst bei genug Versuchen und klarem Unterschied', () => {
    const good = [...times(15, dart('D16', 'D16')), ...times(17, dart('D16', 'S16'))];
    expect(doubleAdvice(after(...good))).toBeNull();
    const bad = [...times(3, dart('D20', 'D20')), ...times(29, dart('D20', 'S20'))];
    const advice = doubleAdvice(after(...good, ...bad));
    expect([advice?.best.number, advice?.worst.number]).toEqual([16, 20]);
    const same = [...times(14, dart('D8', 'D8')), ...times(18, dart('D8', 'S8'))];
    expect(doubleAdvice(after(...good, ...same))).toBeNull();
  });

  it('glüht nach Dichte, nicht nach Größe des Felds', () => {
    const heat = heatOf(after(...times(20, dart('T20', 'T20')), ...times(20, dart('T20', 'S20')), dart('T20', 'S5')), 'steel');
    expect(heat('T20')).toBe(HEAT.length - 1);
    expect(heat('S20')).toBeLessThan(heat('T20'));
    expect(heat('S5')).toBe(1);
    expect(heat('S1')).toBe(0);
  });

  it('liest nur brauchbare Zahlen', () => {
    const book = { steel: after(...times(3, dart('D16', 'D16'))) };
    expect(parseFieldBook(JSON.parse(JSON.stringify(book)))).toEqual(book);
    expect(parseFieldBook({ steel: { hits: { S99: 4, T20: -2, D16: 'x' }, aimed: { D16: 2, S16: 5 }, made: { D16: 9 } }, soft: 7 })).toEqual({ steel: { hits: {}, aimed: { D16: 2 }, made: { D16: 2 } } });
    expect(parseSave({ ...defaultSave(), fields: 'kaputt' })?.fields).toEqual({});
  });

  it('bleibt auch voll unter anderthalb Kilobyte je Scheibe', () => {
    let stats = emptyFields();
    for (const n of NUMBERS) for (const ring of n === 25 ? ['S', 'D'] : ['S', 'D', 'T']) stats = addFieldDart(stats, dart(`D${n}`, `${ring}${n}`));
    const big = JSON.parse(JSON.stringify(stats).replace(/:\d+/g, ':12345')) as FieldStats;
    expect(JSON.stringify(big).length).toBeLessThan(1500);
  });
});

describe('Scheibenmeister', () => {
  const bronze = times(10, dart('S7', 'S7'));
  const silver = times(5, dart('T7', 'T7'));
  const gold = times(3, dart('D7', 'D7'));

  it('geht der Reihe nach von Bronze bis Gold', () => {
    expect(masteryOf(emptyFields(), 7)).toEqual({ rank: 0, next: { task: 'hits', missing: 10 } });
    // Triple zählen auch als Treffer, aber ohne zehn Treffer gibt es noch kein Metall.
    expect(masteryOf(after(...silver), 7)).toEqual({ rank: 0, next: { task: 'hits', missing: 5 } });
    expect(masteryOf(after(...bronze), 7)).toEqual({ rank: 1, next: { task: 'triples', missing: 5 } });
    expect(masteryOf(after(...bronze, ...silver, ...gold), 7)).toEqual({ rank: 3, next: null });
    // Ein Doppel aus Versehen ist keins.
    expect(masteryOf(after(...bronze, ...silver, ...times(3, dart('D16', 'D7'))), 7).rank).toBe(2);
    expect(masteryOf(after(...times(15, dart('D25', 'D25'))), 25).rank).toBe(3);
  });

  it('zahlt jede Stufe genau einmal und zählt beide Scheiben zusammen', () => {
    const before = after(...bronze);
    const now = after(...bronze, ...silver, ...gold);
    expect(rankUps(before, now)).toEqual([{ number: 7, rank: 'silber' }, { number: 7, rank: 'gold' }]);
    expect(rankUps(now, now)).toEqual([]);
    expect(rankCoins(rankUps(emptyFields(), now))).toBe(RANK_COINS[0] + RANK_COINS[1] + RANK_COINS[2]);
    expect(ranksOf(allFields({ steel: after(...bronze), soft: after(...silver) }))[NUMBERS.indexOf(7)]).toBe(2);
    expect(mergeFields(before, now).hits.S7).toBe(20);
  });

  it('bucht Karte, Münzen und Erfahrung mit der Aufnahme', () => {
    const save = defaultSave();
    save.fields = { steel: after(...times(9, dart('S7', 'S7'))) };
    const state = { seats: [{ profile: 'owner', gear: null }], format: { mode: 'x01', start: 501, out: 'double' }, phase: 'unitEnd', matchId: 'x' } as never;
    const rec = startRecorder(state, { day: '2026-12-27', goalId: null, assist: 'locker' })!;
    const booked = bookRecord(save, { ...rec, tally: { ...rec.tally, fields: after(dart('S7', 'S7')) } });
    expect(booked.ranks).toEqual([{ number: 7, rank: 'bronze' }]);
    expect(booked.coins).toBe(RANK_COINS[0]);
    expect(booked.save.fields?.steel?.hits.S7).toBe(10);
    const again = bookRecord(booked.save, { ...rec, tally: { ...rec.tally, fields: after(dart('S7', 'S7')) } });
    expect([again.ranks, again.coins]).toEqual([[], 0]);
  });
});

it('nennt von jeder Zahl nur den höchsten neuen Stern', () => {
  expect(topRanks([{ number: 20, rank: 'bronze' }, { number: 20, rank: 'silber' }, { number: 5, rank: 'bronze' }])).toEqual([{ number: 20, rank: 'silber' }, { number: 5, rank: 'bronze' }]);
  expect(topRanks([])).toEqual([]);
});
