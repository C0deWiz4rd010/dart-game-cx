import { describe, expect, it } from 'vitest';
import { MISS_FIELD, fieldById } from '../src/game/rules/board';
import { toScoredDart, type ScoredDart } from '../src/game/rules/x01';
import type { ApplyResult } from '../src/game/flow/modeEngine';
import { CHALLENGE_DARTS, CHALLENGE_LIMIT_MS, CHALLENGE_TARGETS, challengeMode, type ChallengeState } from '../src/game/flow/modes/challengeMode';
import { practiceMode } from '../src/game/flow/modes/practiceMode';
import { x01Mode } from '../src/game/flow/modes/x01Mode';
import { CHALLENGE_FORMAT, PRACTICE_FORMAT, bestKey, engineFor, fewerDarts, x01Format } from '../src/game/flow/matchSetup';
import { thrown } from './thrown';

const dart = (id: string): ScoredDart => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  return toScoredDart({ kind: 'stuck', field, score: field.score, point: { x: 0, y: 0 } });
};

describe('Modus x01', () => {
  it('führt den Rest je Platz und meldet das gewonnene Leg', () => {
    let state = x01Mode.beginVisit(x01Mode.init(x01Format(170, 'double'), 2, 1), 1);
    const results = ['T20', 'T20', 'D25'].map((id) => {
      const result = x01Mode.applyDart(state, 1, dart(id), thrown());
      state = result.state;
      return result;
    });
    expect(results.map((r) => r.state.rests)).toEqual([[170, 110], [170, 50], [170, 0]]);
    expect(results.map((r) => r.unitWonBy)).toEqual([null, null, 1]);
    expect(results.map((r) => r.couldFinish)).toEqual([false, false, true]);
    expect(results.every((r) => !r.sessionOver)).toBe(true);
    expect(x01Mode.leader?.(state)).toBe(1);
  });

  it('gibt beim Überwerfen den Rest vom Beginn der Aufnahme zurück', () => {
    const start = { ...x01Mode.init(x01Format(301, 'double'), 1, 1), rests: [40] };
    const first = x01Mode.applyDart(x01Mode.beginVisit(start, 0), 0, dart('S20'), thrown());
    expect(first.state.rests).toEqual([20]);
    const bust = x01Mode.applyDart(first.state, 0, dart('T20'), thrown());
    expect(bust).toMatchObject({ verdict: { kind: 'bust', reason: 'over' }, visitOver: true, unitWonBy: null });
    expect(bust.state.rests).toEqual([40]);
  });
});

describe('Training', () => {
  it('endet nie', () => {
    let state = practiceMode.init(PRACTICE_FORMAT, 1, 1);
    for (let i = 0; i < 1000; i += 1) {
      const result = practiceMode.applyDart(practiceMode.beginVisit(state, 0), 0, dart(i % 2 ? 'T20' : 'MISS'), thrown());
      expect(result).toMatchObject({ unitWonBy: null, sessionOver: false, visitOver: false });
      state = result.state;
    }
    expect(practiceMode.timeLimitMs).toBeUndefined();
  });
});

describe('Challenge', () => {
  const begin = (seed: number): ChallengeState => challengeMode.init(CHALLENGE_FORMAT, 1, seed);
  const hits = (seed: number, count: number): string[] => {
    let state = begin(seed);
    return Array.from({ length: count }, () => {
      const { target } = state;
      state = challengeMode.applyDart(state, 0, dart(target), thrown()).state;
      return target;
    });
  };

  it('würfelt die Ziele allein aus dem Startwert', () => {
    expect(hits(7, 50)).toEqual(hits(7, 50));
    expect(hits(7, 50)).not.toEqual(hits(8, 50));
    const seen = hits(3, 300);
    expect(new Set(seen)).toEqual(new Set(CHALLENGE_TARGETS));
    seen.slice(1).forEach((target, i) => expect(target).not.toBe(seen[i]));
  });

  it('zählt die Serie und gibt nach jedem Treffer volle Zeit und neun Darts', () => {
    const start = begin(5);
    const miss = challengeMode.applyDart(start, 0, dart('MISS'), thrown());
    expect(miss).toMatchObject({ verdict: { kind: 'miss' }, sessionOver: false, state: { dartsLeft: CHALLENGE_DARTS - 1, streak: 0 } });
    expect(miss.restartClock).toBeFalsy();
    const hit = challengeMode.applyDart(miss.state, 0, dart(start.target), thrown());
    expect(hit).toMatchObject({ verdict: { kind: 'hit' }, sessionOver: false, restartClock: true, state: { dartsLeft: CHALLENGE_DARTS, streak: 1 } });
    expect(challengeMode.timeLimitMs?.(hit.state)).toBe(CHALLENGE_LIMIT_MS);
  });

  it('endet nach neun Fehlwürfen, der neunte darf noch treffen', () => {
    const throwNine = (last: (target: string) => string): ApplyResult<ChallengeState> => {
      let state = begin(5);
      for (let i = 1; i < CHALLENGE_DARTS; i += 1) {
        const result = challengeMode.applyDart(state, 0, dart('MISS'), thrown());
        expect(result.sessionOver).toBe(false);
        state = result.state;
      }
      return challengeMode.applyDart(state, 0, dart(last(state.target)), thrown());
    };
    expect(throwNine(() => 'MISS').sessionOver).toBe(true);
    expect(throwNine((target) => target)).toMatchObject({ sessionOver: false, state: { streak: 1 } });
  });

  it('wertet weder Abpraller noch das Einfachfeld als Treffer', () => {
    const state = { ...begin(5), target: 'T20' };
    const bounce = toScoredDart({ kind: 'bounce', field: fieldById('T20'), score: 0, point: { x: 0, y: 0 } });
    expect(challengeMode.applyDart(state, 0, bounce, thrown()).verdict.kind).toBe('miss');
    expect(challengeMode.applyDart(state, 0, dart('S20'), thrown()).verdict.kind).toBe('miss');
  });
});

describe('Bestwert', () => {
  it('die wenigsten Darts gewinnen und null zählt nicht als 0', () => {
    expect(bestKey(x01Format(501, 'double'))).toBe('x01:501:double');
    expect(bestKey(PRACTICE_FORMAT)).toBeNull();
    expect(bestKey(CHALLENGE_FORMAT)).toBeNull();
    expect(fewerDarts(null, 30)).toBe(30);
    expect(fewerDarts(undefined, 30)).toBe(30);
    expect(fewerDarts(24, 30)).toBe(24);
    expect(fewerDarts(30, 24)).toBe(24);
  });

  it('kennt nur Modi mit Regeln', () => {
    expect(engineFor('x01').id).toBe('x01');
    expect(() => engineFor('quatsch' as never)).toThrow();
  });
});
