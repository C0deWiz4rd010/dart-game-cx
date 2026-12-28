import { SEGMENTS } from '../../../rules/board';
import { createRng, hashInts } from '../../../rules/rng';
import type { ModeEngine, Tint } from '../../modeEngine';
import { fieldOf, paint, powerOf, stepsBetween, wedge } from '../lights';
import { newTally, openTally, tallyDart, type Tally } from '../rounds';

export const ECHO_ROUNDS = 6;
const HIT = 20;
/** So viele Nachbarn verrät das Bull. */
const SWARM = 5;

/** Was ein Dart verraten hat: `steps` Felder bis zum Nachtfalter. Beim Bull stehen dort die fünf Felder, in denen er sitzt. */
export interface Echo {
  at: number;
  steps: number;
  swarm?: number[];
}

export interface EchoState extends Tally {
  seed: number;
  /** Wo der Nachtfalter gerade sitzt, je Platz ein eigener. */
  prey: number[];
  /** Der wievielte es ist. */
  nth: number[];
  /** Alle Echos zu diesem Falter. Sie bleiben, auch wenn die Aufnahme vorbei ist. */
  echoes: Echo[][];
}

/** Der nächste Falter sitzt nie dort, wo der letzte saß. */
const hide = (seed: number, seat: number, nth: number, last: number | null): number => {
  const free = SEGMENTS.filter((n) => n !== last);
  return free[Math.floor(createRng(hashInts(seed, seat, nth, 77)).next() * free.length)];
};

const far = (from: number, to: number): number => Math.abs(stepsBetween(from, to) ?? 0);

/** Wo der Falter nach allen Echos noch sitzen kann. */
export const echoPlaces = ({ echoes }: Pick<EchoState, 'echoes'>, seat: number): number[] =>
  SEGMENTS.filter((n) => echoes[seat].every(({ at, steps, swarm }) => (swarm ? swarm.includes(n) : far(at, n) === steps)));

const HOT = 2;
const WARM = 5;
/** Rot heißt ganz nah, Gold nah, Violett weit weg. Die Schritte stehen dazu auf der Anzeige. */
export const heatOf = (steps: number): Tint => (steps <= HOT ? 'danger' : steps <= WARM ? 2 : 'zone');

/** Auf der dunklen Scheibe sitzt ein Nachtfalter. Jeder Dart schickt ein Echo zurück: So viele Felder daneben. */
export const echoMode: ModeEngine<EchoState> = {
  id: 'echo',
  init: (_format, seats, seed) => {
    const each = Array.from({ length: seats }, (_, seat) => seat);
    return { ...newTally(seats, ECHO_ROUNDS), seed, prey: each.map((seat) => hide(seed, seat, 0, null)), nth: each.map(() => 0), echoes: each.map(() => []) };
  },
  beginVisit: (state, seat) => openTally(state, seat),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const { segment } = field;
    const prey = state.prey[seat];
    const put = <T>(list: readonly T[], value: T): T[] => list.map((old, i) => (i === seat ? value : old));
    if (segment === prey) {
      const nth = state.nth[seat] + 1;
      return tallyDart({ ...state, nth: put(state.nth, nth), prey: put(state.prey, hide(state.seed, seat, nth, prey)), echoes: put(state.echoes, []) }, seat, HIT * powerOf(field));
    }
    if (segment === null) return tallyDart(state, seat, 0);
    const at = SEGMENTS.indexOf(prey);
    const shift = Math.floor(createRng(hashInts(state.seed, seat, state.nth[seat], 5)).next() * SWARM);
    const echo: Echo = segment === 25 ? { at: 25, steps: 0, swarm: Array.from({ length: SWARM }, (_, i) => SEGMENTS[(at - shift + i + 20) % 20]) } : { at: segment, steps: far(segment, prey) };
    return tallyDart({ ...state, echoes: put(state.echoes, [...state.echoes[seat].filter((old) => old.at !== echo.at), echo]) }, seat, 0);
  },
  lights: ({ echoes }, seat) => ({
    targets: [],
    painted: paint(echoes[seat].flatMap(({ at, steps, swarm }): [readonly number[], Tint][] => (swarm ? [[swarm.flatMap(wedge), 'good']] : [[wedge(at), heatOf(steps)]]))),
    dark: true
  }),
  // Die KI weiß genauso viel, wie die Echos hergeben.
  worth: (state, seat, field) => {
    const places = echoPlaces(state, seat);
    return field.segment !== null && places.includes(field.segment) ? (HIT * powerOf(field)) / places.length : 0;
  },
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
