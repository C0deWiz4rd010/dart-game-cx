import { describe, expect, it } from 'vitest';
import { emptyFields } from '../src/game/career/fieldStats';
import { DAILY_GOALS } from '../src/game/career/dailyGoal';
import { defaultSave, type LegLog } from '../src/game/save/schema';
import { bestRows, dailyView, gaugesOf, modeBars, ringBars, trendOf, trendStarts, trendTop } from '../src/ui/screens/statsView';
import { careerDe } from '../src/ui/texts/career.de';

const leg = (points: number, darts: number, won = true): LegLog => ({ day: '2026-12-25', mode: 'x01:301:single', assist: 'locker', opponent: 'heinz', offset: 0, darts, points, won });

describe('Statistikseite', () => {
  it('zeigt den Verlauf der letzten zwanzig Legs', () => {
    const points = trendOf([leg(301, 0), ...Array.from({ length: 25 }, (_, i) => leg(301, 30 - i, i % 2 === 0))], 301);
    expect(points).toHaveLength(20);
    expect(points[19]).toEqual({ average: (301 / 6) * 3, won: true });
    expect(trendTop(points)).toBe(160);
    expect(trendTop([{ average: 31, won: true }])).toBe(60);
  });

  it('mischt keine Legs verschiedener Länge', () => {
    const long = (darts: number): LegLog => ({ ...leg(501, darts), mode: 'x01:501:double' });
    const log = [long(30), leg(301, 20), long(27), leg(301, 18), { ...leg(170, 9), mode: 'x01:170:single' }, { ...leg(40, 12), mode: 'clock' }];
    expect(trendStarts(log)).toEqual([301, 501]);
    expect(trendOf(log, 501).map(({ average }) => Math.round(average))).toEqual([50, 56]);
    expect(trendStarts([leg(301, 9)])).toEqual([]);
  });

  it('kommt mit einem leeren Stand zurecht', () => {
    const save = defaultSave();
    expect(gaugesOf(save).map(({ value, text }) => [value, text])).toEqual([[0, '0,0'], [null, '–'], [null, '–']]);
    expect([bestRows(save), modeBars(save), dailyView(save)]).toEqual([[], [], null]);
    expect(ringBars(emptyFields()).bars.map(({ value }) => value)).toEqual([0, 0, 0, 0]);
  });

  it('stellt die Skala so, dass kein Zeiger anschlägt', () => {
    const save = defaultSave();
    Object.assign(save.stats, { darts: 3, points: 140, legsWon: 3, legsLost: 1, checkouts: 6, checkoutDarts: 10 });
    expect(gaugesOf(save).map(({ value, top, note }) => [Math.round(value ?? -1), top, note])).toEqual([[140, 180, undefined], [60, 100, '6 von 10 Darts'], [75, 100, '3 von 4']]);
  });

  it('zählt das Bull als eigenen Ring', () => {
    const { all, bars } = ringBars({ ...emptyFields(), hits: { S20: 5, T20: 2, D16: 1, S25: 1, D25: 1 } });
    expect([all, ...bars.map(({ label, value }) => `${label} ${value}`)]).toEqual([10, 'Einfach 5', 'Triple 2', 'Doppel 1', 'Bull 2']);
  });

  it('nennt Bestwerte in der passenden Einheit', () => {
    const save = defaultSave();
    save.bests = { 'x01:501:double': 21, clock: 40, finish: 6, 'x01:301:single': null };
    save.stats.perMode = { cricket: { played: 3, won: 1 }, clock: { played: 5, won: 0 }, unbekannt: { played: 2, won: 0 } };
    expect(bestRows(save)).toEqual([['Rund um die Uhr', '40 Darts'], ['Finish-Training', '6 von 10 geschafft'], ['501 Doppel-Out', '21 Darts']]);
    expect(modeBars(save).map(({ label, text }) => [label, text])).toEqual([['Rund um die Uhr', '5-mal'], ['Cricket', '3-mal, 1 gewonnen']]);
  });

  it('hat zu jedem Ziel einen Text', () => {
    for (const { id } of DAILY_GOALS) expect(careerDe.daily.goals[id], id).toBeTruthy();
  });
});
