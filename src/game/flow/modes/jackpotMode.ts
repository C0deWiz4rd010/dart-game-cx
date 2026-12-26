import { SEGMENTS } from '../../rules/board';
import { createRng, hashInts } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, paint, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const JACKPOT_ROUNDS = 8;
/** So viele Zahlen sind beim ersten, zweiten und dritten Dart gesperrt. */
const DANGERS = [4, 8, 12];
const START_POT = 50;

export interface JackpotState extends Tally {
  seed: number;
  /** Was in dieser Aufnahme auf dem Spiel steht. */
  pot: number;
  /** Alles Verspielte, das Bull holt es. */
  jackpot: number;
  /** Zahlen in der Reihenfolge, in der sie gesperrt werden. */
  order: number[];
  /** Einmal je Match bleibt die Hälfte des Topfs, nur für den ersten Platz mit dem Talent. */
  second?: boolean;
}

/** Nummer des nächsten Darts ab 1, zugleich sein Faktor. */
export const jackpotDart = ({ rounds }: JackpotState): number => Math.min(3, 4 - rounds.left);

const dangers = (state: JackpotState): number[] => state.order.slice(0, DANGERS[jackpotDart(state) - 1]);

/** Punkte, die ein Treffer in den Topf legt. `null`: Der Topf ist weg. */
const gain = (state: JackpotState, segment: number | null, score: number): number | null => {
  if (segment === null || dangers(state).includes(segment)) return null;
  return score * jackpotDart(state) + (segment === 25 ? state.jackpot : 0);
};

/** Jeder Dart zählt mehr als der letzte, aber immer mehr Zahlen sind rot. Wer Rot oder nichts trifft, verliert den Topf. */
export const jackpotMode: ModeEngine<JackpotState> = {
  id: 'jackpot',
  init: ({ perks }, seats, seed) => ({ ...newTally(seats, JACKPOT_ROUNDS), seed, pot: 0, jackpot: START_POT, order: [], ...(perks?.second && { second: true }) }),
  beginVisit: (old, seat) => {
    const state = openTally(old, seat);
    // In einer Runde sind für alle dieselben Zahlen gesperrt.
    const { next } = createRng(hashInts(state.seed, roundOf(state.rounds, seat)));
    const order = SEGMENTS.map((n) => ({ n, at: next() })).sort((a, b) => a.at - b.at).map(({ n }) => n);
    return { ...state, pot: 0, order };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const more = gain(state, field.segment, field.score);
    // Das Talent gehört dem Besitzer, und der sitzt gegen Gegner immer auf Platz 0.
    if (more === null && state.second && seat === 0 && state.pot > 1) {
      const kept = Math.floor(state.pot / 2);
      return { ...tallyDart({ ...state, pot: 0, second: false, jackpot: state.jackpot + state.pot - kept }, seat, kept, { visitOver: true, hit: false }), points: kept, visitPoints: kept };
    }
    if (more === null) return { ...tallyDart({ ...state, pot: 0, jackpot: state.jackpot + state.pot }, seat, 0, { visitOver: true }), points: 0, visitPoints: 0 };
    const pot = state.pot + more;
    const next = { ...state, jackpot: field.segment === 25 ? START_POT : state.jackpot, pot };
    // Nach dem dritten Dart ist der Topf sicher.
    if (state.rounds.left === 1) return { ...tallyDart({ ...next, pot: 0 }, seat, pot), visitPoints: pot };
    return { ...tallyDart(next, seat, 0, { hit: true }), points: more };
  },
  bank: (state, seat) => (state.pot > 0 ? { ...tallyDart({ ...state, pot: 0 }, seat, state.pot, { visitOver: true }), visitPoints: state.pot } : null),
  lights: (state) => ({ targets: state.jackpot > 2 * START_POT ? wedge(25) : [], painted: paint(dangers(state).map((n) => [wedge(n), 'danger'])) }),
  worth: (state, _seat, field) => gain(state, field.segment, field.score) ?? -state.pot,
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
