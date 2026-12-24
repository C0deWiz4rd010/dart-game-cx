import { applyCricketDart, newCricket, type CricketState } from '../../rules/cricket';
import type { ModeEngine } from '../modeEngine';

const total = (marks: readonly number[]): number => marks.reduce((sum, count) => sum + count, 0);

export const cricketMode: ModeEngine<CricketState> = {
  id: 'cricket',
  init: (_format, seats) => newCricket(seats),
  beginVisit: (state) => state,
  applyDart: (state, seat, dart) => {
    const { state: next, counted, won } = applyCricketDart(state, seat, dart);
    return { state: next, verdict: { kind: counted ? 'hit' : 'miss' }, visitOver: won, unitWonBy: won ? seat : null, sessionOver: false };
  },
  // Punkte zuerst, bei Gleichstand die Marken.
  leader: ({ marks, points }) =>
    points.reduce((best, sum, i) => (sum > points[best] || (sum === points[best] && total(marks[i]) > total(marks[best])) ? i : best), 0)
};
