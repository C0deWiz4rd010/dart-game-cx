import { describe, expect, it } from 'vitest';
import { PACE, TURN_LIMIT_MS, turnMs, turnStyle, type TurnStyle } from '../src/game/flow/turnShow';
import { CLIPS } from '../src/game/characters/timing';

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
});
