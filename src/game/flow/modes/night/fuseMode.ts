import { SEGMENTS } from '../../../rules/board';
import { createRng, hashInts } from '../../../rules/rng';
import type { ModeEngine } from '../../modeEngine';
import { fieldOf, paint, powerOf, wedge } from '../lights';
import { decide, headStart, newTally, openTally, tallyDart, type Tally } from '../rounds';

export const FUSE_ROUNDS = 7;
/** Wer ins Dunkle wirft, bekommt eine gewischt. */
export const SHOCK = 10;
/** Für die letzte Lampe. */
export const LAST_LAMP = 50;
/** Vorsprung je Platz, den jemand später dran ist, geteilt durch die Zahl der Spieler. */
const LATE = 40;
/** So viele Lampen weckt das Bull. */
export const RELIT = 3;

export interface FuseState extends Tally {
  seed: number;
  /** Zahlen, die noch leuchten. */
  lit: number[];
  /** Wie oft das Bull schon Lampen geweckt hat. */
  woken: number;
}

/** Die teuersten Lampen gehen zuerst wieder an, sonst lohnte sich das Bull nie. */
const wake = ({ seed, lit, woken }: FuseState): number[] => {
  const { next } = createRng(hashInts(seed, woken, 31));
  const dark = SEGMENTS.filter((n) => !lit.includes(n)).map((n) => ({ n, rank: n + next() * 6 }));
  return dark.sort((a, b) => b.rank - a.rank).slice(0, RELIT).map(({ n }) => n);
};

const gain = ({ lit }: FuseState, segment: number | null, power: number): number => {
  if (segment === null || segment === 25) return 0;
  if (!lit.includes(segment)) return -SHOCK;
  return segment * power + (lit.length === 1 ? LAST_LAMP : 0);
};

/** Jede Zahl zählt nur einmal, dann ist ihre Lampe aus, für alle. */
export const fuseMode: ModeEngine<FuseState> = {
  id: 'fuse',
  init: (_format, seats, seed) => ({ ...newTally(seats, FUSE_ROUNDS), seed, lit: [...SEGMENTS], woken: 0 }),
  // Wer nicht beginnt, findet die besten Lampen schon dunkel.
  beginVisit: (state, seat) => openTally(headStart(state, seat, (order, seats) => Math.round((order * LATE) / seats)), seat),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const { segment } = field;
    if (segment === 25) {
      const woken = wake(state);
      return tallyDart({ ...state, lit: [...state.lit, ...woken], woken: state.woken + 1 }, seat, 0, { hit: woken.length > 0 });
    }
    // Unter null geht es nicht, sonst wäre ein schlechter Anfang das Ende.
    const won = Math.max(gain(state, segment, powerOf(field)), -state.points[seat]);
    const lit = state.lit.filter((n) => n !== segment);
    const result = tallyDart({ ...state, lit }, seat, won, { hit: segment !== null && state.lit.includes(segment) });
    // Ist alles dunkel, ist Feierabend.
    return lit.length > 0 || result.sessionOver ? result : { ...result, visitOver: true, ...decide(result.state.points) };
  },
  lights: ({ lit }) => ({ targets: [], painted: paint([[lit.flatMap(wedge), 2]]), dark: true }),
  worth: (state, _seat, field) => (field.segment === 25 ? (state.lit.length < 5 ? 14 : 0) : gain(state, field.segment, powerOf(field))),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
