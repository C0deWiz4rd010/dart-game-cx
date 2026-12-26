import { SEGMENTS, type Field } from '../../rules/board';
import { lampsOf } from '../../rules/lamps';
import { createRng } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const LUCKY_ROUNDS = 8;

export type LuckyRule = 'doubles' | 'even' | 'odd' | 'small' | 'flip' | 'bull' | 'noRings' | 'left' | 'last' | 'twins';

export interface LuckyState extends Tally {
  /** Regel je Runde. */
  rules: LuckyRule[];
  /** Zahl des vorigen Darts dieser Aufnahme, 0 am Anfang. */
  before: number;
}

interface Dart {
  no: number;
  before: number;
}

const factor = ({ ring, isDouble }: Field): number => (ring === 'triple' ? 3 : isDouble ? 2 : 1);

/** Punkte eines Feldes nach der Regel dieser Runde. */
const RULES: Record<LuckyRule, (field: Field, dart: Dart) => number> = {
  doubles: (field) => (field.isDouble ? field.score * 4 : field.score),
  even: ({ segment, score }) => ((segment ?? 1) % 2 === 0 ? score * 2 : 0),
  odd: ({ segment, score }) => ((segment ?? 0) % 2 === 1 ? score * 2 : 0),
  small: ({ segment, score }) => ((segment ?? 99) <= 10 ? score * 5 : 0),
  flip: (field) => (field.segment === null || field.segment === 25 ? field.score : (21 - field.segment) * factor(field)),
  bull: ({ segment, score }) => (segment === 25 ? score * 4 : score),
  noRings: ({ ring, score }) => (ring === 'triple' || ring === 'double' ? 0 : score * 2),
  left: ({ segment, score }) => (SEGMENTS.indexOf(segment ?? 0) > 10 ? score * 2 : segment === 25 ? score : 0),
  last: ({ score }, { no }) => (no === 3 ? score * 3 : score),
  twins: ({ segment, score }, { before }) => (segment !== null && segment === before ? score * 3 : score)
};

const NAMES = Object.keys(RULES) as LuckyRule[];

export const luckyRule = ({ rules, rounds }: LuckyState, seat: number): LuckyRule => rules[Math.min(LUCKY_ROUNDS, roundOf(rounds, seat)) - 1];

const value = (state: LuckyState, seat: number, field: Field): number => RULES[luckyRule(state, seat)](field, { no: 4 - state.rounds.left, before: state.before });

/** Felder, die diese Regel besonders macht. */
const LIT: Partial<Record<LuckyRule, readonly number[]>> = {
  doubles: [0, ...SEGMENTS.flatMap((n) => lampsOf(`D${n}`))],
  even: SEGMENTS.filter((n) => n % 2 === 0).flatMap(wedge),
  odd: [...SEGMENTS.filter((n) => n % 2 === 1).flatMap(wedge), 0, 1],
  small: SEGMENTS.filter((n) => n <= 10).flatMap(wedge),
  bull: [0, 1],
  noRings: [0, 1, ...SEGMENTS.flatMap((n) => lampsOf(`S${n}`))],
  left: SEGMENTS.slice(11).flatMap(wedge)
};

/** Jede Runde gilt eine andere Regel. Sie steht vor dem Wurf fest und ist für alle gleich. */
export const luckyMode: ModeEngine<LuckyState> = {
  id: 'lucky',
  init: (_format, seats, seed) => {
    const { next } = createRng(seed);
    const rules = NAMES.map((rule) => ({ rule, at: next() })).sort((a, b) => a.at - b.at).slice(0, LUCKY_ROUNDS).map(({ rule }) => rule);
    return { ...newTally(seats, LUCKY_ROUNDS), rules, before: 0 };
  },
  beginVisit: (state, seat) => ({ ...openTally(state, seat), before: 0 }),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    return tallyDart({ ...state, before: field.segment ?? 0 }, seat, value(state, seat, field));
  },
  lights: (state, seat) => {
    const rule = luckyRule(state, seat);
    if (rule === 'twins') return only(state.before > 0 ? wedge(state.before) : []);
    return only(LIT[rule] ?? []);
  },
  worth: value,
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
