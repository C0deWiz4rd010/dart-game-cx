import type { ModeEngine } from '../modeEngine';
import { decide, newTally, openTally, tallyDart, type Tally } from './rounds';

export const HIGH_SCORE_ROUNDS = 7;
/** So viele Aufnahmen zählen am Ende. */
export const HIGH_SCORE_BEST = 3;

export interface HighScoreState extends Tally {
  /** Alle Aufnahmen je Platz, die laufende steht hinten. */
  visits: number[][];
}

const bestOf = (visits: readonly number[]): number => [...visits].sort((a, b) => b - a).slice(0, HIGH_SCORE_BEST).reduce((sum, n) => sum + n, 0);

/** Sieben Aufnahmen, nur die drei besten zählen. Ein Fehlwurf ist also halb so schlimm. */
export const highScoreMode: ModeEngine<HighScoreState> = {
  id: 'highscore',
  init: (_format, seats) => ({ ...newTally(seats, HIGH_SCORE_ROUNDS), visits: Array.from({ length: seats }, () => []) }),
  beginVisit: (state, seat) => ({ ...openTally(state, seat), visits: state.visits.map((list, i) => (i === seat ? [...list, 0] : list)) }),
  applyDart: (state, seat, dart) => {
    const visits = state.visits.map((list, i) => (i === seat ? list.map((sum, k) => (k === list.length - 1 ? sum + dart.points : sum)) : list));
    const result = tallyDart({ ...state, visits }, seat, 0);
    const points = visits.map(bestOf);
    return {
      ...result,
      state: { ...result.state, points },
      verdict: { kind: 'progress' },
      points: dart.points,
      ...(result.sessionOver ? { tied: undefined, ...decide(points) } : {})
    };
  },
  worth: (_state, _seat, field) => field.score,
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
