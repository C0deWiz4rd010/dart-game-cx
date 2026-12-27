import { SEGMENTS } from '../../rules/board';
import { lampAt } from '../../rules/lamps';
import type { ModeEngine, Tint } from '../modeEngine';
import { fieldOf, paint, powerOf } from './lights';
import { isOpening, newTally, openTally, tallyDart, type Tally } from './rounds';

export const TERRITORY_ROUNDS = 8;
export const MAX_WALL = 3;
/** Der letzte Dart ist hier ein Vorteil. Wer beginnt, besitzt dafür schon Land. Gemessen mit `tools/balance/firstSeat.mjs`. */
const HEAD_START: readonly number[] = [20, 3];

export interface TerritoryState extends Tally {
  /** Besitzer je Zahl im Uhrzeigersinn ab der 20, -1 ist frei. */
  owner: number[];
  /** Mauern je Zahl, 0 bis 3. */
  wall: number[];
}

type Land = Pick<TerritoryState, 'owner' | 'wall'>;

const change = ({ owner, wall }: Land, i: number, who: number, height: number): Land => ({
  owner: owner.map((old, k) => (k === i ? who : old)), wall: wall.map((old, k) => (k === i ? height : old))
});

/** Fremde Mauern müssen erst fallen. Was an Kraft übrig bleibt, baut die eigene. */
const strike = (land: Land, i: number, seat: number, power: number): Land => {
  const { owner, wall } = land;
  if (owner[i] === seat) return change(land, i, seat, Math.min(MAX_WALL, wall[i] + power));
  const left = power - wall[i];
  if (left < 0) return change(land, i, owner[i], -left);
  return left === 0 ? change(land, i, -1, 0) : change(land, i, seat, left);
};

/** Das Bull nimmt sich das nächste freie Land, sonst stärkt es die schwächste eigene Mauer. */
const bullTarget = ({ owner, wall }: Land, seat: number): number => {
  const free = owner.indexOf(-1);
  if (free >= 0) return free;
  return owner.reduce((best, who, i) => (who === seat && (best < 0 || wall[i] < wall[best]) ? i : best), -1);
};

const landOf = (owner: readonly number[], seat: number): number => owner.filter((who) => who === seat).length;

const after = (state: Land, seat: number, segment: number | null, power: number): Land => {
  if (segment === null) return state;
  const i = segment === 25 ? bullTarget(state, seat) : SEGMENTS.indexOf(segment);
  return i < 0 ? state : strike(state, i, seat, power);
};

/** Jeder Treffer erobert die Zahl oder verstärkt sie. Nach acht Runden gewinnt, wem die meisten gehören. */
export const territoryMode: ModeEngine<TerritoryState> = {
  id: 'territory',
  init: (_format, seats) => ({ ...newTally(seats, TERRITORY_ROUNDS), owner: SEGMENTS.map(() => -1), wall: SEGMENTS.map(() => 0) }),
  beginVisit: (state, seat) => {
    const next = openTally(state, seat);
    if (!isOpening(state.rounds)) return next;
    const land = HEAD_START.reduce<Land>((sum, segment) => change(sum, SEGMENTS.indexOf(segment), seat, 1), next);
    return { ...next, ...land, points: next.points.map((_, i) => landOf(land.owner, i)) };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const land = after(state, seat, field.segment, powerOf(field));
    const points = state.points.map((_, i) => landOf(land.owner, i));
    return { ...tallyDart({ ...state, ...land, points }, seat, 0, { hit: powerOf(field) > 0 }) };
  },
  lights: ({ owner, wall }) => ({
    targets: [],
    // Eine Mauer färbt außen, zwei auch innen, drei dazu die Ringe.
    painted: paint(owner.flatMap((who, i): [number[], Tint][] => (who < 0 ? [] : [[[4, 2, 3, 5].slice(0, wall[i] === MAX_WALL ? 4 : wall[i]).map((ring) => lampAt(ring, i)), who]])))
  }),
  worth: (state, seat, field) => {
    const land = after(state, seat, field.segment, powerOf(field));
    const value = ({ owner, wall }: Land): number =>
      owner.reduce((sum, who, i) => sum + (who === seat ? 1 + 0.12 * wall[i] : who < 0 ? 0 : -(0.8 + 0.15 * wall[i]) / Math.max(1, state.points.length - 1)), 0);
    return value(land) - value(state);
  },
  leader: ({ points }) => points.indexOf(Math.max(...points))
};
