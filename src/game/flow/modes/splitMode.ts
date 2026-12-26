import { SEGMENTS, type Field } from '../../rules/board';
import { lampsOf } from '../../rules/lamps';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

/** Verlangte Felder je Runde: eine Zahl, irgendein Doppel oder irgendein Triple. */
export const SPLIT_TARGETS: readonly (number | 'double' | 'triple')[] = [15, 16, 'double', 17, 18, 'triple', 19, 20, 25];
const START = 40;

export interface SplitState extends Tally {
  /** In dieser Aufnahme saß schon einer. */
  safe: boolean;
}

export const splitTarget = ({ rounds }: SplitState, seat: number): number | 'double' | 'triple' =>
  SPLIT_TARGETS[Math.min(SPLIT_TARGETS.length, roundOf(rounds, seat)) - 1];

const fits = (field: Field, target: number | 'double' | 'triple'): boolean =>
  target === 'triple' ? field.ring === 'triple' : target === 'double' ? field.isDouble : field.segment === target;

/** Jede Runde ein anderes Ziel. Wer es mit allen drei Darts verfehlt, verliert die Hälfte seiner Punkte. */
export const splitMode: ModeEngine<SplitState> = {
  id: 'split',
  init: (_format, seats) => {
    const state = newTally(seats, SPLIT_TARGETS.length);
    return { ...state, points: state.points.map(() => START), safe: false };
  },
  beginVisit: (state, seat) => ({ ...openTally(state, seat), safe: false }),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const hit = fits(field, splitTarget(state, seat));
    const safe = state.safe || hit;
    const lost = !safe && state.rounds.left === 1;
    return tallyDart({ ...state, safe }, seat, hit ? field.score : lost ? -Math.ceil(state.points[seat] / 2) : 0, { hit });
  },
  lights: (state, seat) => {
    const target = splitTarget(state, seat);
    if (typeof target === 'number') return only(wedge(target));
    return only(SEGMENTS.flatMap((n) => lampsOf(target === 'double' ? `D${n}` : `T${n}`)));
  },
  worth: (state, seat, field) => (fits(field, splitTarget(state, seat)) ? field.score + (state.safe ? 0 : state.points[seat] / 2) : 0),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
