import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const SHANGHAI_ROUNDS = 7;
const RINGS = 3;

export interface ShanghaiState extends Tally {
  /** Getroffene Ringe der laufenden Aufnahme. */
  rings: string[];
}

export const shanghaiNumber = ({ rounds }: ShanghaiState, seat: number): number => Math.min(SHANGHAI_ROUNDS, roundOf(rounds, seat));

/** In Runde 1 zählt nur die 1, in Runde 7 nur die 7. Einfach, Doppel und Triple in einer Aufnahme gewinnen sofort. */
export const shanghaiMode: ModeEngine<ShanghaiState> = {
  id: 'shanghai',
  init: (_format, seats) => ({ ...newTally(seats, SHANGHAI_ROUNDS), rings: [] }),
  beginVisit: (state, seat) => ({ ...openTally(state, seat), rings: [] }),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const hit = field.segment === shanghaiNumber(state, seat);
    const rings = hit && !state.rings.includes(field.ring) ? [...state.rings, field.ring] : state.rings;
    const result = tallyDart({ ...state, rings }, seat, hit ? field.score : 0);
    return rings.length === RINGS ? { ...result, visitOver: true, unitWonBy: seat, sessionOver: true, tied: undefined } : result;
  },
  lights: (state, seat) => only(wedge(shanghaiNumber(state, seat))),
  worth: (state, seat, field) => {
    if (field.segment !== shanghaiNumber(state, seat)) return 0;
    const last = state.rings.length === RINGS - 1 && !state.rings.includes(field.ring);
    return field.score + (last ? 200 : 0);
  },
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
