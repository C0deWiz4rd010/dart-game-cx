import { SEGMENTS, type Field } from '../../rules/board';
import { lampAt } from '../../rules/lamps';
import type { ModeEngine, Tint } from '../modeEngine';
import { fieldOf, paint, powerOf } from './lights';
import { newRounds, openRound, useDart, decide, type Rounds } from './rounds';

/** Zweimal um den Zahlenring. */
export const LADDER_GOAL = 40;
export const LADDER_ROUNDS = 15;
/** Vom Feld links geht es hinauf zum Feld rechts. */
export const LADDERS: Readonly<Record<number, number>> = { 5: 13, 11: 22, 18: 27, 29: 36 };
/** Und hier rutscht man hinunter. */
export const SLIDES: Readonly<Record<number, number>> = { 9: 2, 16: 8, 24: 15, 32: 20, 38: 28 };

export interface LadderState {
  rounds: Rounds;
  /** Feld je Platz, 0 ist der Start. */
  at: number[];
}

/** Einfach 1, Doppel 2, Triple 3, äußeres Bull 4, Bull 5. */
export const stepsFor = (field: Field): number => (field.segment === 25 ? (field.isDouble ? 5 : 4) : powerOf(field));

export const landing = (from: number, steps: number): number => {
  const to = Math.min(LADDER_GOAL, from + steps);
  return LADDERS[to] ?? SLIDES[to] ?? to;
};

/** Die erste Runde läuft außen, die zweite innen. Im breiten Feld leuchten Leitern und Rutschen, im Ring daneben stehen die Figuren. */
const signAt = (place: number): number => lampAt(place <= SEGMENTS.length ? 4 : 2, (place - 1) % SEGMENTS.length);
const pieceAt = (place: number): number => lampAt(place <= SEGMENTS.length ? 5 : 3, (place - 1) % SEGMENTS.length);

/** Brettspiel um den Zahlenring. Der Ring, den man trifft, ist der Würfel. */
export const ladderMode: ModeEngine<LadderState> = {
  id: 'ladder',
  init: (_format, seats) => ({ rounds: newRounds(seats, LADDER_ROUNDS), at: Array.from({ length: seats }, () => 0) }),
  beginVisit: (state, seat) => ({ ...state, rounds: openRound(state.rounds, seat) }),
  applyDart: (state, seat, dart) => {
    const steps = stepsFor(fieldOf(dart));
    const to = steps === 0 ? state.at[seat] : landing(state.at[seat], steps);
    const { rounds, done } = useDart(state.rounds);
    const at = state.at.map((old, i) => (i === seat ? to : old));
    const won = to >= LADDER_GOAL;
    return {
      state: { rounds, at },
      verdict: { kind: to > state.at[seat] ? 'hit' : 'miss' },
      visitOver: won,
      ...(won ? { unitWonBy: seat, sessionOver: true } : done ? decide(at) : { unitWonBy: null, sessionOver: false })
    };
  },
  lights: ({ at }, seat) => {
    const signs = (list: Readonly<Record<number, number>>, tint: Tint): [number[], Tint][] => Object.keys(list).map((place) => [[signAt(Number(place))], tint]);
    const pieces = at.flatMap((place, i): [number[], Tint][] => (place > 0 && i !== seat ? [[[pieceAt(place)], i]] : []));
    return { targets: at[seat] > 0 ? [pieceAt(at[seat])] : [], painted: paint([...signs(LADDERS, 'good'), ...signs(SLIDES, 'danger'), ...pieces]) };
  },
  worth: ({ at }, seat, field) => {
    const steps = stepsFor(field);
    return steps === 0 ? 0 : landing(at[seat], steps) - at[seat];
  },
  leader: ({ at }) => at.indexOf(Math.max(...at))
};
