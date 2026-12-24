import { describe, expect, it } from 'vitest';
import { PACE, TURN_LIMIT_MS, ownMood, throwCue, turnMs, turnStyle, watchMood, type TurnStyle } from '../src/game/flow/turnShow';
import { CLIPS, releaseMs } from '../src/game/characters/timing';

const LONGEST_FLIGHT_MS = 400;

describe('Zug des Gegners', () => {
  it.each(['full', 'compact'] as TurnStyle[])('bleibt in der Fassung %s im Zeitrahmen', (style) => {
    expect(turnMs(style, [LONGEST_FLIGHT_MS, LONGEST_FLIGHT_MS, LONGEST_FLIGHT_MS])).toBeLessThanOrEqual(TURN_LIMIT_MS[style]);
  });

  it('zeigt nur den ersten Zug und Finish-Chancen in voller Länge', () => {
    expect(turnStyle({ visit: 0, canFinish: false, calm: false })).toBe('full');
    expect(turnStyle({ visit: 3, canFinish: false, calm: false })).toBe('compact');
    expect(turnStyle({ visit: 3, canFinish: true, calm: false })).toBe('full');
    expect(turnStyle({ visit: 0, canFinish: true, calm: true })).toBe('compact');
  });

  it('lässt jedem Wurfstil Zeit zum Ausholen', () => {
    for (const id of ['throwCalm', 'throwHard', 'throwLob'] as const) {
      const releaseMs = ((CLIPS[id].release ?? 0) / 30) * 1000;
      expect(releaseMs, id).toBeLessThan(PACE.full.nextMs);
    }
  });

  it('lässt die Hand genau am Ende der Phase los, auch wenn die Zeit knapp ist', () => {
    for (const id of ['throwCalm', 'throwHard', 'throwLob'] as const) {
      for (const pace of [PACE.full.firstMs, PACE.full.nextMs, PACE.compact.firstMs, PACE.compact.nextMs]) {
        const { startMs, timeScale } = throwCue(pace, releaseMs(id));
        expect(startMs).toBeGreaterThanOrEqual(0);
        expect(startMs + releaseMs(id, timeScale), `${id} ${pace}`).toBeCloseTo(pace, 6);
        expect(timeScale).toBeLessThan(2);
      }
    }
  });

  it('reagiert auf eigene und fremde Aufnahmen', () => {
    const visit = { score: 45, bust: false, won: false };
    expect(ownMood({ ...visit, won: true }).clip).toBe('win');
    expect(ownMood({ ...visit, bust: true }).clip).toBe('bust');
    expect(ownMood({ ...visit, score: 180 }).clip).toBe('c180');
    expect(ownMood(visit)).toEqual({ clip: null, expression: 'neutral', big: false });
    expect(watchMood({ ...visit, won: true }).clip).toBe('lose');
    expect(watchMood({ ...visit, score: 140 }).expression).toBe('shocked');
    expect(watchMood({ ...visit, bust: true }).expression).toBe('smug');
  });
});
