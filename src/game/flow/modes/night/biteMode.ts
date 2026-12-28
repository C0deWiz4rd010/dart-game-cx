import { SEGMENTS } from '../../../rules/board';
import { createRng, hashInts } from '../../../rules/rng';
import type { ModeEngine } from '../../modeEngine';
import { fieldOf, paint, powerOf, wedge } from '../lights';
import { isOpening, newTally, openTally, roundOf, tallyDart, type Tally } from '../rounds';

export const BITE_ROUNDS = 8;
/** So viel saugt ein einfacher Biss, Doppel und Triple entsprechend mehr. */
export const SIP = 20;
const NECKS = 3;

export interface BiteState extends Tally {
  seed: number;
  /** Rote Zahlen dieser Runde. */
  necks: number[];
  /** Wer Knoblauch hat, ist bis zu seiner nächsten Aufnahme sicher. */
  garlic: boolean[];
  /** Wen der letzte Dart gebissen hat und um wie viel. */
  bitten: { seat: number; points: number } | null;
}

/** Drei rote Zahlen, nie nebeneinander und in einer Runde für alle dieselben. */
const necksOf = (seed: number, round: number): number[] => {
  const { next } = createRng(hashInts(seed, round, 13));
  const at = Math.floor(next() * 20);
  return Array.from({ length: NECKS }, (_, i) => SEGMENTS[(at + i * 6 + Math.floor(next() * 4)) % 20]);
};

/** Gebissen wird immer, wer am meisten hat und keinen Knoblauch trägt. */
export const victimOf = ({ points, garlic, rounds }: Pick<BiteState, 'points' | 'garlic' | 'rounds'>, seat: number): number | null => {
  // Verglichen wird je Aufnahme, sonst träfe es immer den, der in der Runde schon dran war.
  const rich = (i: number): number => points[i] / Math.max(1, rounds.visits[i]);
  const open = points.flatMap((sum, i) => (i !== seat && !garlic[i] && sum > 0 ? [i] : []));
  return open.length === 0 ? null : open.reduce((best, i) => (rich(i) > rich(best) ? i : best));
};

/** In der letzten Runde wird es hell, da saugt es sich nur noch halb so gut. */
export const isDawn = ({ rounds }: Pick<BiteState, 'rounds'>, seat: number): boolean => roundOf(rounds, seat) === BITE_ROUNDS;

const sipOf = (state: BiteState, seat: number, power: number): number => {
  const victim = victimOf(state, seat);
  return victim === null ? 0 : Math.min((SIP * power) / (isDawn(state, seat) ? 2 : 1), state.points[victim]);
};

/** Punkte sammeln wie immer. Wer eine rote Zahl trifft, saugt dem Reichsten welche ab. Das Bull ist Knoblauch. */
export const biteMode: ModeEngine<BiteState> = {
  id: 'bite',
  init: (_format, seats, seed) => ({ ...newTally(seats, BITE_ROUNDS), seed, necks: necksOf(seed, 1), garlic: Array.from({ length: seats }, () => false), bitten: null }),
  beginVisit: (old, seat) => {
    const state = openTally(old, seat);
    const round = roundOf(state.rounds, seat);
    // Wer beginnt, wird sonst zweimal gebissen, ohne zurückbeißen zu können: gleich am Anfang und ganz am Ende.
    const starts = isOpening(old.rounds) || (round === BITE_ROUNDS && state.rounds.visits.every((n, i) => i === seat || n < BITE_ROUNDS));
    return { ...state, necks: necksOf(state.seed, round), garlic: state.garlic.map((has, i) => (i === seat ? starts : has)), bitten: null };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const { segment } = field;
    if (segment === 25) return tallyDart({ ...state, garlic: state.garlic.map((has, i) => has || i === seat), bitten: null }, seat, field.score);
    if (segment === null || !state.necks.includes(segment)) return tallyDart({ ...state, bitten: null }, seat, field.score);
    const [victim, sip] = [victimOf(state, seat), sipOf(state, seat, powerOf(field))];
    if (victim === null) return tallyDart({ ...state, bitten: null }, seat, field.score);
    return tallyDart({ ...state, points: state.points.map((sum, i) => (i === victim ? sum - sip : sum)), bitten: { seat: victim, points: sip } }, seat, field.score + sip);
  },
  lights: ({ necks }) => ({ targets: [], painted: paint([[necks.flatMap(wedge), 'danger'], [wedge(25), 'good']]) }),
  worth: (state, seat, field) => {
    if (field.segment === 25) return field.score + (state.garlic[seat] ? 0 : 12);
    return field.score + (field.segment !== null && state.necks.includes(field.segment) ? 2 * sipOf(state, seat, powerOf(field)) : 0);
  },
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
