import { describe, expect, it } from 'vitest';
import { DAILY_GOALS } from '../src/game/career/dailyGoal';
import { defaultSave, type LegLog } from '../src/game/save/schema';
import { bestRows, dailyView, lifetimeRows, modeRows, trendOf, trendStarts, trendTop } from '../src/ui/screens/statsView';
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
    expect(lifetimeRows(save)[0]).toEqual(['Finish-Quote', '–']);
    expect([bestRows(save), modeRows(save), dailyView(save)]).toEqual([[], [], null]);
  });

  it('nennt Bestwerte in der passenden Einheit', () => {
    const save = defaultSave();
    save.bests = { 'x01:501:double': 21, clock: 40, finish: 6, 'x01:301:single': null };
    save.stats.perMode = { cricket: { played: 3, won: 1 }, unbekannt: { played: 2, won: 0 } };
    expect(bestRows(save)).toEqual([['Rund um die Uhr', '40 Darts'], ['Finish-Training', '6 von 10 geschafft'], ['501 Doppel-Out', '21 Darts']]);
    expect(modeRows(save)).toEqual([['Cricket', '3-mal gespielt, 1-mal gewonnen']]);
  });

  it('hat zu jedem Ziel einen Text', () => {
    for (const { id } of DAILY_GOALS) expect(careerDe.daily.goals[id], id).toBeTruthy();
  });
});
