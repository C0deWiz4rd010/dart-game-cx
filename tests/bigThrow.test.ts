import { describe, expect, it, vi } from 'vitest';
import { BigThrow, bigKind } from '../src/game/flow/bigThrow';
import type { MatchState } from '../src/game/flow/matchFlow';
import { MOMENT_MS, WINNER_MS } from '../src/game/flow/turnShow';
import { REPLAY, replayMs, sceneAt } from '../src/game/three/ThrowReplay';

const POINTS = [{ x: 0, y: 103 }, { x: 4, y: 101 }, { x: -5, y: 99 }];
const visit = (points: number[], more: object = {}): MatchState =>
  ({
    format: { mode: 'x01' }, seats: [{ profile: 'owner' }, { profile: null }], seat: 0, phase: 'visitEnd', winner: null, playoff: null, stuck: POINTS,
    visitDarts: points.map((p) => ({ points: p, bounced: false })), outcome: { unitWonBy: null }, ...more
  }) as never;

describe('Wiederholung von außen', () => {
  it('läuft nur bei großen eigenen Würfen', () => {
    expect(bigKind(visit([60, 60, 60]))).toBe('oneEighty');
    expect(bigKind(visit([60, 60, 57]))).toBeNull();
    expect(bigKind(visit([60, 25, 40], { outcome: { unitWonBy: 0 }, phase: 'unitEnd' }))).toBe('highFinish');
    expect(bigKind(visit([20, 20, 40], { outcome: { unitWonBy: 0 }, phase: 'unitEnd' }))).toBeNull();
    expect(bigKind(visit([40], { phase: 'result', winner: 0 }))).toBe('match');
    // Der andere gewinnt, der Gegner wirft, oder der letzte Dart liegt am Boden.
    expect(bigKind(visit([40], { phase: 'result', winner: 1 }))).toBeNull();
    expect(bigKind(visit([60, 60, 60], { seat: 1 }))).toBeNull();
    expect(bigKind({ ...visit([60, 60, 60]), visitDarts: [{ points: 40, bounced: true }] } as never)).toBeNull();
  });

  it('kommt höchstens zweimal je Match, der Matchdart hat immer Platz', () => {
    const play = vi.fn();
    const show = new BigThrow({ play, cancel: vi.fn(), isOn: true }, { set: () => ({}) as never, ready: () => true, clip: () => undefined, keen: () => false, started: vi.fn(), landed: vi.fn() });
    expect(show.show(visit([60, 60, 60]))).toBe(replayMs(REPLAY.moment));
    expect(show.show(visit([60, 60, 60]))).toBe(0);
    expect(show.show(visit([40], { phase: 'result', winner: 0 }))).toBe(replayMs(REPLAY.match));
    expect(play).toHaveBeenCalledTimes(2);
    expect(play.mock.calls[0][0]).toMatchObject({ point: POINTS[2], others: POINTS.slice(0, 2) });
  });

  it('hält niemanden auf: höchstens 2,5 Sekunden, und der Sieg dauert nicht länger als sonst', () => {
    expect(replayMs(REPLAY.moment)).toBeLessThanOrEqual(2500);
    expect(replayMs(REPLAY.moment)).toBeGreaterThan(MOMENT_MS);
    expect(replayMs(REPLAY.match)).toBeLessThanOrEqual(WINNER_MS / 2);
  });

  it('teilt die Zeit lückenlos auf die Bilder auf', () => {
    const { windupMs, flightMs, restMs } = REPLAY.moment;
    expect(sceneAt(0, REPLAY.moment)).toEqual({ part: 'windup', share: 0 });
    expect(sceneAt(windupMs + flightMs / 2, REPLAY.moment)).toEqual({ part: 'flight', share: 0.5 });
    expect(sceneAt(windupMs + flightMs + restMs, REPLAY.moment).part).toBe('cheer');
    expect(sceneAt(9999, REPLAY.moment).part).toBe('over');
    expect(sceneAt(0, { ...REPLAY.moment, windupMs: 0 }).part).toBe('flight');
  });
});
