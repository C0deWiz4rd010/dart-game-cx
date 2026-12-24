import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { RIVALS } from '../src/game/ai/roster';
import { createMatch, dartKey, reduce, skipToHuman, type FlowDeps, type FlowEffect, type FlowStep, type MatchState, type SeatConfig } from '../src/game/flow/matchFlow';
import { PRACTICE_FORMAT, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';

const deps: FlowDeps = { engine: engineFor('x01'), planBotDart };
const LENA = humanSeat('Lena', 'owner');
const seatOf = (index: number, strengthOffset = 0): SeatConfig => {
  const { id, name } = RIVALS[index % RIVALS.length];
  return botSeat(name, id, strengthOffset);
};

/** Spielt bis zum Ende und liefert jeden gewerteten Dart mit dem Schlussstand. */
const play = (start: MatchState, next: (state: MatchState) => FlowStep) => {
  let state = start;
  const effects: FlowEffect[] = [];
  while (state.phase !== 'result') {
    const step = next(state);
    if (step.state === state) throw new Error(`Hängt in ${state.phase}`);
    state = step.state;
    effects.push(...step.effects);
  }
  const { mode, stats, unitsWon, winner, throwId } = state;
  return { darts: effects.flatMap((e) => (e.t === 'dartScored' ? [[e.throwId, e.seat, e.dart, e.settled]] : [])), mode, stats, unitsWon, winner, throwId };
};

const tick = (state: MatchState): FlowStep => reduce(state, { t: 'tick', dtMs: 500 }, deps);

describe('KI im Ablauf', () => {
  it('spielt ganze Matches nur mit Ticks zu Ende, Vorspulen ergibt dieselben Würfe', () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const format = x01Format(([170, 301, 501] as const)[seed % 3], seed % 2 ? 'double' : 'single', 1 + (seed % 2));
      const start = createMatch(matchConfig(format, [seatOf(seed), seatOf(seed + 1 + (seed % 5), 15 * (seed % 3))], seed), deps);
      const normal = play(start, tick);
      expect(normal.winner).not.toBeNull();
      expect(normal.darts).toHaveLength(normal.throwId);
      expect(play(start, (state) => skipToHuman(state, deps))).toEqual(normal);
    }
  });

  it('gegen einen Menschen ändert Vorspulen ebenfalls kein Ergebnis', () => {
    // Der Mensch wirft hier wie Kalle, damit seine Darts in beiden Läufen gleich sind.
    const human = (state: MatchState): FlowStep => {
      const settled = planBotDart({ ...state, seats: [seatOf(2), state.seats[1]] }, dartKey(state));
      return reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled }, deps);
    };
    for (let seed = 0; seed < 30; seed += 1) {
      const start = createMatch(matchConfig(x01Format(301, seed % 2 ? 'double' : 'single', 2), [LENA, seatOf(seed)], seed), deps);
      const normal = play(start, (state) => (state.phase === 'aiming' ? human(state) : tick(state)));
      const quick = play(start, (state) => {
        if (state.phase === 'aiming') return human(state);
        return state.phase === 'unitEnd' ? tick(state) : skipToHuman(state, deps);
      });
      expect(quick).toEqual(normal);
    }
  });

  it('kennt nur Gegner aus der Liste und nur x01', () => {
    const start = (seat: SeatConfig, format = x01Format(301, 'double')): MatchState => createMatch(matchConfig(format, [seat], 1), deps);
    const key = { matchSeed: 1, leg: 0, visit: 0, seat: 0, dart: 0 } as const;
    expect(() => planBotDart(start(LENA), key)).toThrow('Unbekannter Gegner');
    expect(() => planBotDart({ ...start(seatOf(0)), format: PRACTICE_FORMAT }, key)).toThrow('Modus ohne Gegner');
  });
});
