import type { ModeEngine } from '../modeEngine';
import { decide, newRounds, openRound, useDart, type Rounds } from './rounds';

export const COUNT_UP_ROUNDS = 8;

export interface CountUpState {
  rounds: Rounds;
  points: number[];
}

/** Acht Runden lang zählt jeder Punkt. */
export const countUpMode: ModeEngine<CountUpState> = {
  id: 'countup',
  init: (_format, seats) => ({ rounds: newRounds(seats, COUNT_UP_ROUNDS), points: Array.from({ length: seats }, () => 0) }),
  beginVisit: (state, seat) => ({ ...state, rounds: openRound(state.rounds, seat) }),
  applyDart: (state, seat, dart) => {
    const { rounds, done } = useDart(state.rounds);
    const points = state.points.map((sum, i) => (i === seat ? sum + dart.points : sum));
    return {
      state: { rounds, points },
      verdict: { kind: 'progress' },
      visitOver: false,
      ...(done ? decide(points) : { unitWonBy: null, sessionOver: false })
    };
  },
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
