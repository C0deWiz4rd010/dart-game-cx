import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/game/career/achievements';
import { DAILY_GOALS } from '../src/game/career/dailyGoal';
import { defaultSave, type LegLog } from '../src/game/save/schema';
import { achievementRows, bestRows, dailyView, lifetimeRows, modeRows, trendOf, trendTop } from '../src/ui/screens/statsView';
import { careerDe } from '../src/ui/texts/career.de';

const leg = (points: number, darts: number, won = true): LegLog => ({ day: '2026-12-25', mode: 'x01:301:single', assist: 'locker', opponent: 'heinz', offset: 0, darts, points, won });

describe('Statistikseite', () => {
  it('zeigt den Verlauf der letzten zwanzig Legs', () => {
    const points = trendOf([leg(301, 0), ...Array.from({ length: 25 }, (_, i) => leg(301, 30 - i, i % 2 === 0))]);
    expect(points).toHaveLength(20);
    expect(points[19]).toEqual({ average: (301 / 6) * 3, won: true });
    expect(trendTop(points)).toBe(160);
    expect(trendTop([{ average: 31, won: true }])).toBe(60);
  });

  it('kommt mit einem leeren Stand zurecht', () => {
    const save = defaultSave();
    expect(lifetimeRows(save)[0]).toEqual(['Finish-Quote', '–']);
    expect([bestRows(save), modeRows(save), dailyView(save)]).toEqual([[], [], null]);
    expect(achievementRows(save).every(({ day }) => day === null)).toBe(true);
  });

  it('nennt Bestwerte in der passenden Einheit', () => {
    const save = defaultSave();
    save.bests = { 'x01:501:double': 21, clock: 40, finish: 6, 'x01:301:single': null };
    save.stats.perMode = { cricket: { played: 3, won: 1 }, unbekannt: { played: 2, won: 0 } };
    expect(bestRows(save)).toEqual([['Rund um die Uhr', '40 Darts'], ['Finish-Training', '6 von 10 geschafft'], ['501 Doppel-Out', '21 Darts']]);
    expect(modeRows(save)).toEqual([['Cricket', '3-mal gespielt, 1-mal gewonnen']]);
  });

  it('hat zu jedem Ziel und jedem Erfolg einen Text', () => {
    for (const { id } of DAILY_GOALS) expect(careerDe.daily.goals[id], id).toBeTruthy();
    for (const { id } of ACHIEVEMENTS) expect(careerDe.achievements.list[id], id).toHaveLength(2);
    expect(careerDe.achievements.unlocked('erste180')).toBe('Erfolg: Einhundertachtzig!');
    expect(careerDe.achievements.since('2026-12-25')).toBe('Seit dem 25.12.2026');
  });
});
