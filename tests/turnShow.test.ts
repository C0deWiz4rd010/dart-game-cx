import { describe, expect, it } from 'vitest';
import { MOMENT_MS, TURN_LIMIT_MS, aimMs, humanMood, ownMood, playoffResult, throwCue, turnMs, turnStyle, watchMood, type Tempo, type TurnStyle } from '../src/game/flow/turnShow';
import { CLIPS, releaseMs } from '../src/game/characters/timing';

const LONGEST_FLIGHT_MS = 410;
const TEMPOS: Tempo[] = ['slow', 'normal', 'fast'];

describe('Zug des Gegners', () => {
  it.each(['full', 'compact'] as TurnStyle[])('bleibt in der Fassung %s im Zeitrahmen', (style) => {
    for (const tempo of TEMPOS) expect(turnMs(style, [LONGEST_FLIGHT_MS, LONGEST_FLIGHT_MS, LONGEST_FLIGHT_MS], tempo), tempo).toBeLessThanOrEqual(TURN_LIMIT_MS[style]);
  });

  it.each(['full', 'compact'] as TurnStyle[])('unterscheidet in der Fassung %s Eilige und Gemütliche spürbar', (style) => {
    const [slow, normal, fast] = TEMPOS.map((tempo) => aimMs(style, 0, tempo) + 2 * aimMs(style, 1, tempo));
    expect(slow / fast).toBeGreaterThan(style === 'full' ? 1.4 : 1.25);
    expect(normal).toBeGreaterThan(fast);
    expect(slow).toBeGreaterThan(normal);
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
      expect(releaseMs, id).toBeLessThan(aimMs('full', 1, 'normal'));
    }
  });

  it('lässt die Hand genau am Ende der Phase los, auch wenn die Zeit knapp ist', () => {
    for (const id of ['throwCalm', 'throwHard', 'throwLob'] as const) {
      for (const pace of TEMPOS.flatMap((tempo) => [aimMs('full', 0, tempo), aimMs('full', 1, tempo), aimMs('compact', 0, tempo), aimMs('compact', 1, tempo)])) {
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

  it('eigene Aufnahmen bekommen nur bei 180, Überworfen und Sieg ein Bild', () => {
    const visit = { score: 45, bust: false, won: false };
    expect(humanMood({ ...visit, score: 180 })?.clip).toBe('c180');
    expect(humanMood({ ...visit, bust: true })?.clip).toBe('bust');
    expect(humanMood({ ...visit, won: true })?.clip).toBe('win');
    for (const score of [0, 45, 100, 177]) expect(humanMood({ ...visit, score }), String(score)).toBeNull();
    // Länger als eine gewöhnliche Pause, aber nie so lang wie ein Zug des Gegners.
    expect(MOMENT_MS).toBeLessThan(TURN_LIMIT_MS.compact);
  });
});

it('im Stechen freut sich über das Bull, wer es wirft, und der andere erschrickt', () => {
  expect(ownMood(playoffResult(0)).clip).toBe('good');
  expect(watchMood(playoffResult(0)).expression).toBe('shocked');
  expect(watchMood(playoffResult(80)).expression).toBe('neutral');
  expect(watchMood(playoffResult(null)).expression).toBe('grin');
});
