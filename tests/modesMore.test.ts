import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { planClock, planCricket } from '../src/game/ai/planMarks';
import { RIVALS } from '../src/game/ai/roster';
import { MAX_BOT_VISITS, createMatch, dartKey, reduce, skipToHuman, type FlowDeps, type FlowEffect, type FlowStep, type MatchState, type SeatConfig } from '../src/game/flow/matchFlow';
import {
  CLOCK_FORMAT,
  CRICKET_FORMAT,
  FINISH_FORMAT,
  bestKey,
  botSeat,
  engineFor,
  humanSeat,
  matchConfig
} from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { CLOCK_NUMBERS, clockMode, type ClockState } from '../src/game/flow/modes/clockMode';
import { cricketMode } from '../src/game/flow/modes/cricketMode';
import { FINISH_COUNT, finishMode, type FinishState } from '../src/game/flow/modes/finishMode';
import { MISS_FIELD, aimPoint, fieldById } from '../src/game/rules/board';
import { bestRoute, canFinish } from '../src/game/rules/checkout';
import { CRICKET_NUMBERS, applyCricketDart, newCricket, type CricketState } from '../src/game/rules/cricket';
import { toScoredDart, type ScoredDart } from '../src/game/rules/x01';
import { parseMatch } from '../src/game/save/matchSnapshot';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { thrown } from './thrown';

const dart = (id: string): ScoredDart => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  return toScoredDart({ kind: 'stuck', field, score: field.score, point: { x: 0, y: 0 } });
};
const BOUNCE = toScoredDart({ kind: 'bounce', field: fieldById('T20'), score: 0, point: { x: 0, y: 0 } });

const LENA = humanSeat('Lena', 'owner');
const TOM = humanSeat('Tom', 'guest');
const bot = (index: number, offset = 0): SeatConfig => botSeat(RIVALS[index % 6].name, RIVALS[index % 6].id, offset);
const depsFor = (format: MatchFormat): FlowDeps => ({ engine: engineFor(format.mode), planBotDart });
const roundTrip = (state: MatchState): MatchState => JSON.parse(JSON.stringify(state)) as MatchState;

/** Spielt bis zum Ergebnis und merkt sich alle gewerteten Darts. */
const play = (start: MatchState, next: (state: MatchState) => FlowStep) => {
  let state = start;
  const effects: FlowEffect[] = [];
  while (state.phase !== 'result') {
    const step = next(state);
    if (step.state === state) throw new Error(`Hängt in ${state.phase}`);
    state = step.state;
    effects.push(...step.effects);
  }
  const { mode, stats, unitsWon, winner, throwId, visitNo } = state;
  return { darts: effects.flatMap((e) => (e.t === 'dartScored' ? [[e.throwId, e.seat, e.dart, e.settled, e.verdict]] : [])), mode, stats, unitsWon, winner, throwId, visitNo };
};

/** Ein Mensch, der genau das genannte Feld trifft. */
const humanThrow = (state: MatchState, id: string, deps: FlowDeps): FlowStep => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  const point = id === 'MISS' ? { x: 0, y: 200 } : aimPoint(id);
  const settled: SettledThrow = { aim: point, settled: { kind: 'stuck', field, score: field.score, point }, flightMs: 300, breakdown: null };
  return reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled }, deps);
};

describe('Rund um die Uhr', () => {
  const start = (seats = 1): ClockState => clockMode.init(CLOCK_FORMAT, seats, 1);

  it('zählt Einfach, Doppel und Triple als genau einen Schritt', () => {
    let state = start();
    for (const id of ['S1', 'D2', 'T3']) {
      const result = clockMode.applyDart(state, 0, dart(id), thrown());
      expect(result).toMatchObject({ verdict: { kind: 'hit' }, visitOver: false, unitWonBy: null });
      state = result.state;
    }
    expect(state.done).toEqual([3]);
    for (const miss of [dart('S3'), dart('S5'), dart('MISS'), BOUNCE]) {
      expect(clockMode.applyDart(state, 0, miss, thrown())).toMatchObject({ verdict: { kind: 'miss' }, state: { done: [3] } });
    }
  });

  it('geht von 1 bis 20 und endet mit beiden Feldern des Bulls', () => {
    expect(CLOCK_NUMBERS).toHaveLength(21);
    for (const last of ['S25', 'D25']) {
      let state = start(2);
      for (let n = 1; n <= 20; n += 1) state = clockMode.applyDart(state, 1, dart(`S${n}`), thrown()).state;
      expect(state.done).toEqual([0, 20]);
      expect(clockMode.applyDart(state, 1, dart('S20'), thrown()).verdict.kind).toBe('miss');
      expect(clockMode.applyDart(state, 1, dart(last), thrown())).toMatchObject({ state: { done: [0, 21] }, visitOver: true, unitWonBy: 1 });
      expect(clockMode.leader?.(state)).toBe(1);
    }
  });

  it('allein mit 21 Treffern in sieben Aufnahmen fertig, zu zweit mit Übergabe', () => {
    const deps = depsFor(CLOCK_FORMAT);
    const next = (state: MatchState): FlowStep => {
      if (state.phase !== 'aiming') return reduce(state, state.phase === 'flight' ? { t: 'landed', throwId: state.throwId } : { t: 'continue' }, deps);
      const n = CLOCK_NUMBERS[(state.mode as ClockState).done[state.seat]];
      // Tom trifft nur mit dem ersten Dart jeder Aufnahme.
      return humanThrow(state, state.seat === 1 && state.dartInVisit > 0 ? 'MISS' : `S${n}`, deps);
    };
    const solo = play(createMatch(matchConfig(CLOCK_FORMAT, [LENA], 1), deps), next);
    expect(solo).toMatchObject({ winner: 0, throwId: 21, visitNo: 6 });
    const duel = play(createMatch(matchConfig(CLOCK_FORMAT, [LENA, TOM], 1, 1), deps), next);
    expect(duel).toMatchObject({ winner: 0, mode: { done: [21, 7] } });
  });
});

describe('Finish-Training', () => {
  const start = (seed: number): FinishState => finishMode.init(FINISH_FORMAT, 1, seed);

  it('würfelt aus dem Startwert lauter machbare, immer höhere Finishes', () => {
    expect(start(5)).toEqual(start(5));
    const series = Array.from({ length: 200 }, (_, seed) => start(seed).finishes);
    expect(new Set(series.map((s) => s.join())).size).toBeGreaterThan(190);
    for (const finishes of series) {
      expect(finishes).toHaveLength(FINISH_COUNT);
      finishes.forEach((rest, i) => {
        expect(canFinish(rest, 3, 'double'), String(rest)).toBe(true);
        if (i > 0) expect(rest).toBeGreaterThan(finishes[i - 1]);
      });
      expect(finishes.slice(0, 2).every((rest) => canFinish(rest, 1, 'double'))).toBe(true);
    }
  });

  it('zeigt nach dem letzten Dart noch das alte Finish und erst in der nächsten Aufnahme das neue', () => {
    const first = finishMode.beginVisit(start(5), 0);
    expect(first).toMatchObject({ round: 0, visit: { rest: first.finishes[0] } });
    const double = `D${first.finishes[0] / 2}`;
    const done = finishMode.applyDart(first, 0, dart(double), thrown());
    expect(done).toMatchObject({ verdict: { kind: 'checkout' }, visitOver: true, unitWonBy: null, sessionOver: false, couldFinish: true, state: { round: 0, solved: 1 } });
    expect(finishMode.beginVisit(done.state, 0)).toMatchObject({ round: 1, solved: 1, visit: { rest: first.finishes[1], darts: [] } });
  });

  it('überworfen oder ohne Doppel beendet ist nicht gelöst', () => {
    const state = { ...start(5), visit: { startRest: 20, rest: 20, darts: [] } };
    for (const id of ['T20', 'S20', 'S19']) {
      expect(finishMode.applyDart(state, 0, dart(id), thrown())).toMatchObject({ verdict: { kind: 'bust' }, visitOver: true, state: { solved: 0 } });
    }
  });

  it('endet nach zehn Aufnahmen, egal wie viele gelöst sind', () => {
    const deps = depsFor(FINISH_FORMAT);
    const session = (field: (mode: FinishState, dartsLeft: number) => string) =>
      play(createMatch(matchConfig(FINISH_FORMAT, [LENA], 9), deps), (state) =>
        state.phase === 'aiming'
          ? humanThrow(state, field(state.mode as FinishState, 3 - state.dartInVisit), deps)
          : reduce(state, state.phase === 'flight' ? { t: 'landed', throwId: state.throwId } : { t: 'continue' }, deps)
      );
    const perfect = session(({ visit }, left) => bestRoute(visit.rest, left, 'double')?.darts[0] ?? 'MISS');
    expect(perfect).toMatchObject({ winner: null, mode: { solved: FINISH_COUNT }, visitNo: FINISH_COUNT - 1, stats: [{ visits: FINISH_COUNT, busts: 0 }] });
    expect(session(() => 'MISS')).toMatchObject({ winner: null, mode: { solved: 0 }, throwId: 3 * FINISH_COUNT });
    expect(session(() => 'T20').mode).toMatchObject({ round: FINISH_COUNT - 1 });
  });
});

describe('Cricket', () => {
  /** Wirft der Reihe nach, `1:T20` heißt Platz 1 trifft T20. */
  const run = (throws: string, from: CricketState = newCricket(2)) =>
    throws.split(' ').reduce(
      (last, entry) => {
        const [seat, id] = entry.split(':');
        return applyCricketDart(last.state, Number(seat), dart(id));
      },
      { state: from, counted: false, won: false }
    );
  const marks = (state: CricketState, seat: number, number: number): number => state.marks[seat][CRICKET_NUMBERS.indexOf(number)];
  const all = (value: number): number[] => CRICKET_NUMBERS.map(() => value);

  it('zählt Marken nach Ring, das Bull außen einfach und innen doppelt', () => {
    const { state } = run('0:S20 0:D19 0:T18 0:S25 1:D25');
    expect([20, 19, 18, 25].map((n) => marks(state, 0, n))).toEqual([1, 2, 3, 1]);
    expect(marks(state, 1, 25)).toBe(2);
    expect(state.points).toEqual([0, 0]);
  });

  it('gibt für überzählige Marken desselben Darts Punkte', () => {
    expect(run('0:D20 0:T20').state).toMatchObject({ points: [40, 0] });
    expect(run('0:D25 0:D25').state).toMatchObject({ points: [25, 0] });
    expect(run('0:T16 0:T16 0:S16 0:D16').state.points).toEqual([96, 0]);
  });

  it('gibt keine Punkte, sobald beide geschlossen haben, alte bleiben', () => {
    const closed = run('0:T20 0:S20 1:T20 0:T20');
    expect(closed.state.points).toEqual([20, 0]);
    expect(closed.counted).toBe(false);
    // Beim Schließen einer schon geschlossenen Zahl zählen nur die fehlenden Marken.
    const late = run('0:T20 1:D20 1:T20');
    expect(late).toMatchObject({ counted: true, state: { points: [0, 0] } });
    expect(marks(late.state, 1, 20)).toBe(3);
  });

  it('ignoriert andere Zahlen, Fehlwürfe und Abpraller', () => {
    const start = newCricket(2);
    for (const other of [dart('T14'), dart('D1'), dart('MISS'), BOUNCE]) {
      expect(applyCricketDart(start, 0, other)).toEqual({ state: start, counted: false, won: false });
    }
    expect(cricketMode.applyDart(start, 0, dart('S14'), thrown()).verdict.kind).toBe('miss');
    expect(start).toEqual(newCricket(2));
  });

  it('gewinnt nur, wer alles zu hat und nicht zurückliegt', () => {
    const nearly = (points: number[], theirs = 0): CricketState => ({ marks: [[3, 3, 3, 3, 3, 3, 2], all(theirs)], points });
    expect(run('0:S25', nearly([0, 0])).won).toBe(true);
    expect(run('0:S25', nearly([40, 40])).won).toBe(true);
    expect(run('0:S25', nearly([0, 1])).won).toBe(false);
    // Derselbe Dart schließt und holt den Rückstand auf.
    expect(run('0:D25', nearly([0, 25]))).toMatchObject({ won: true, state: { points: [25, 25] } });
    expect(run('0:D25', nearly([0, 26])).won).toBe(false);
  });

  it('wer alles zu hat und zurückliegt, gewinnt erst mit Punkten', () => {
    const behind: CricketState = { marks: [all(3), [3, 3, 3, 3, 3, 0, 3]], points: [0, 40] };
    expect(run('0:T20', behind).won).toBe(false);
    expect(run('0:T15', behind).won).toBe(true);
    // Schließt der andere vorher seine letzte Zahl, hat er gewonnen.
    expect(run('0:D15 1:T15', behind)).toMatchObject({ won: true, state: { points: [30, 40] } });
  });

  it('allein genügt das Schließen', () => {
    const result = run('0:T20 0:T19 0:T18 0:T17 0:T16 0:T15 0:T20 0:D25 0:S25', newCricket(1));
    expect(result).toMatchObject({ won: true, state: { points: [0] } });
  });

  it('meldet Sieg und Führung an den Ablauf', () => {
    const state: CricketState = { marks: [all(0), [3, 3, 3, 3, 3, 3, 2]], points: [0, 0] };
    expect(cricketMode.leader?.(state)).toBe(1);
    expect(cricketMode.leader?.({ ...state, points: [15, 0] })).toBe(0);
    expect(cricketMode.applyDart(state, 1, dart('S25'), thrown())).toMatchObject({ verdict: { kind: 'hit' }, visitOver: true, unitWonBy: 1 });
  });

  it('die KI schließt von oben und punktet bei Rückstand', () => {
    const field = (mine: number[], theirs: number[], points: number[]): string => planCricket({ marks: [mine, theirs], points }, 0).field;
    expect(field(all(0), all(0), [0, 0])).toBe('T20');
    expect(field([3, 1, 0, 0, 0, 0, 0], all(0), [20, 0])).toBe('T19');
    expect(field([3, 1, 0, 0, 0, 0, 0], all(0), [0, 20])).toBe('T20');
    expect(field([3, 1, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0], [0, 20])).toBe('T18');
    expect(field([3, 2, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0], [0, 0])).toBe('S19');
    expect(field([3, 3, 3, 3, 3, 3, 1], all(0), [0, 0])).toBe('D25');
  });
});

describe('KI in Rund um die Uhr und Cricket', () => {
  it('zielt auf die verlangte Zahl und merkt, wenn der andere fast fertig ist', () => {
    expect(planClock({ done: [0, 18] }, 0)).toEqual({ field: 'S1', threatened: false });
    expect(planClock({ done: [20, 19] }, 0)).toEqual({ field: 'D25', threatened: true });
  });

  it.each([CLOCK_FORMAT, CRICKET_FORMAT])('$mode: ganze Matches enden, Vorspulen und Speichern ändern keinen Wurf', (format) => {
    const deps = depsFor(format);
    for (let seed = 0; seed < 60; seed += 1) {
      const seats = [bot(seed), bot(seed + 1 + (seed % 5), 15 * (seed % 3))];
      const start = createMatch(matchConfig({ ...format, legsToWin: 1 + (seed % 2) }, seats, seed), deps);
      const normal = play(start, (state) => reduce(roundTrip(state), { t: 'tick', dtMs: 500 }, deps));
      expect(normal.winner).not.toBeNull();
      expect(normal.visitNo, `Startwert ${seed}`).toBeLessThan(MAX_BOT_VISITS - 1);
      expect(play(start, (state) => skipToHuman(state, deps))).toEqual(normal);
    }
  });

  it.each([CLOCK_FORMAT, CRICKET_FORMAT])('$mode: auch zwei Heinze werden ohne Notbremse fertig, Rex schlägt Heinz meist', (format) => {
    const deps = depsFor(format);
    const match = (a: number, b: number, seed: number) =>
      play(createMatch(matchConfig(format, [bot(a), bot(b)], seed), deps), (state) => skipToHuman(state, deps));
    let wins = 0;
    for (let seed = 0; seed < 60; seed += 1) {
      expect(match(0, 0, seed).visitNo).toBeLessThan(MAX_BOT_VISITS - 1);
      wins += match(0, 5, seed).winner === 1 ? 1 : 0;
    }
    expect(wins).toBeGreaterThan(50);
  });

  it.each([CLOCK_FORMAT, CRICKET_FORMAT])('$mode: ein offenes Match gegen einen Bot übersteht das Speichern', (format) => {
    const deps = depsFor(format);
    let state = reduce(createMatch(matchConfig(format, [bot(3), LENA], 4), deps), { t: 'start' }, deps).state;
    state = skipToHuman(state, deps).state;
    expect(state).toMatchObject({ phase: 'aiming', seat: 1 });
    expect(parseMatch(roundTrip(state))).toEqual(state);
    const key = dartKey(state);
    expect(planBotDart({ ...state, seat: 0 }, key)).toEqual(planBotDart(roundTrip({ ...state, seat: 0 }), key));
  });

  it('das Finish-Training übersteht das Speichern und kennt keinen Gegner', () => {
    const deps = depsFor(FINISH_FORMAT);
    const { state } = reduce(createMatch(matchConfig(FINISH_FORMAT, [LENA], 4), deps), { t: 'start' }, deps);
    expect(parseMatch(roundTrip(state))).toEqual(state);
    expect(() => planBotDart({ ...state, seats: [bot(0)] }, dartKey(state))).toThrow('Modus ohne Gegner');
  });
});

it('nur Rund um die Uhr hat einen Bestwert in Darts', () => {
  expect([CLOCK_FORMAT, FINISH_FORMAT, CRICKET_FORMAT].map(bestKey)).toEqual(['clock', null, null]);
});
