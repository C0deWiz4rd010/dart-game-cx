import { SEGMENTS, type Field } from '../../rules/board';
import { lampAt } from '../../rules/lamps';
import type { ModeEngine, Tint } from '../modeEngine';
import { fieldOf, paint, powerOf } from './lights';
import { decide, isOpening, newRounds, openRound, useDart, type Rounds } from './rounds';

/** Zweimal um den Zahlenring. */
export const LADDER_GOAL = 40;
export const LADDER_ROUNDS = 15;
/** Wer nicht beginnt, steht schon auf diesem Feld. Gemessen mit `tools/balance/firstSeat.mjs`. */
const HEAD_START = 4;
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

/** Womit ein ordentlicher Werfer rechnen kann: Anteile für 0 bis 5 Schritte beim Zielen auf Einfach, Doppel, Triple und Bull. */
const DICE = [[0.05, 0.85, 0.05, 0.05, 0, 0], [0.3, 0.45, 0.25, 0, 0, 0], [0.05, 0.7, 0, 0.25, 0, 0], [0, 0.65, 0, 0, 0.25, 0.1]];

/** Darts, die von jedem Feld aus im Mittel noch fehlen. Nur so lohnt sich ein kleiner Umweg über eine Rutsche. */
const TO_GO: readonly number[] = (() => {
  const need = Array.from({ length: LADDER_GOAL + 1 }, (_, at) => LADDER_GOAL - at);
  for (let round = 0; round < 200; round += 1) {
    for (let at = LADDER_GOAL - 1; at >= 0; at -= 1) {
      need[at] = 1 + Math.min(...DICE.map((dice) => dice.reduce((sum, share, steps) => sum + share * need[steps === 0 ? at : landing(at, steps)], 0)));
    }
  }
  return need;
})();

/** Die erste Runde läuft außen, die zweite innen. Im breiten Feld leuchten Leitern und Rutschen, im Ring daneben stehen die Figuren. */
const signAt = (place: number): number => lampAt(place <= SEGMENTS.length ? 4 : 2, (place - 1) % SEGMENTS.length);
const pieceAt = (place: number): number => lampAt(place <= SEGMENTS.length ? 5 : 3, (place - 1) % SEGMENTS.length);

/** Brettspiel um den Zahlenring. Der Ring, den man trifft, ist der Würfel. */
export const ladderMode: ModeEngine<LadderState> = {
  id: 'ladder',
  init: (_format, seats) => ({ rounds: newRounds(seats, LADDER_ROUNDS), at: Array.from({ length: seats }, () => 0) }),
  beginVisit: (state, seat) => ({
    rounds: openRound(state.rounds, seat),
    at: isOpening(state.rounds) ? state.at.map((place, i) => (i === seat ? place : HEAD_START)) : state.at
  }),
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
      ...(won ? { unitWonBy: seat, sessionOver: true } : done ? { ...decide(at), unfinished: true } : { unitWonBy: null, sessionOver: false })
    };
  },
  lights: ({ at }, seat) => {
    const signs = (list: Readonly<Record<number, number>>, tint: Tint): [number[], Tint][] => Object.keys(list).map((place) => [[signAt(Number(place))], tint]);
    const pieces = at.flatMap((place, i): [number[], Tint][] => (place > 0 && i !== seat ? [[[pieceAt(place)], i]] : []));
    return { targets: at[seat] > 0 ? [pieceAt(at[seat])] : [], painted: paint([...signs(LADDERS, 'good'), ...signs(SLIDES, 'danger'), ...pieces]) };
  },
  worth: ({ at }, seat, field) => {
    const steps = stepsFor(field);
    return steps === 0 ? 0 : TO_GO[at[seat]] - TO_GO[landing(at[seat], steps)];
  },
  leader: ({ at }) => at.indexOf(Math.max(...at))
};
