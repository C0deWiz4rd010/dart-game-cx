import { applyCricketDart, newCricket, type CricketState } from '../../rules/cricket';
import { allClosed, closedByOthers, CLOSED, CRICKET_NUMBERS } from '../../rules/cricket';
import { lampsOf } from '../../rules/lamps';
import type { ModeEngine, ModeLights } from '../modeEngine';
import { paint } from './lights';

const total = (marks: readonly number[]): number => marks.reduce((sum, count) => sum + count, 0);

/** Offene Zahlen leuchten ganz außen, geschlossene mit Aussicht auf Punkte in der eigenen Farbe. */
const lights = (state: CricketState, seat: number): ModeLights => {
  const open = CRICKET_NUMBERS.filter((_, i) => state.marks[seat][i] < CLOSED);
  const mine = CRICKET_NUMBERS.filter((_, i) => state.marks[seat][i] >= CLOSED && !closedByOthers(state, seat, i));
  const rings = (n: number): number[] => (n === 25 ? [0, 1] : [...lampsOf(`D${n}`), ...lampsOf(`T${n}`)]);
  return { targets: open.flatMap(rings), painted: paint(mine.map((n) => [rings(n), seat])) };
};

export const cricketMode: ModeEngine<CricketState> = {
  id: 'cricket',
  init: (_format, seats) => newCricket(seats),
  beginVisit: (state) => state,
  applyDart: (state, seat, dart) => {
    const { state: next, counted, won } = applyCricketDart(state, seat, dart);
    return { state: next, verdict: { kind: counted ? 'hit' : 'miss' }, visitOver: won, unitWonBy: won ? seat : null, sessionOver: false };
  },
  lights,
  // Punkte zuerst, bei Gleichstand die Marken.
  leader: ({ marks, points }) =>
    points.reduce((best, sum, i) => (sum > points[best] || (sum === points[best] && total(marks[i]) > total(marks[best])) ? i : best), 0)
};

/** Wie Cricket, aber überzählige Treffer schreiben den anderen Punkte an. Wer alles zuhat und am wenigsten Punkte, gewinnt. */
export const cutthroatMode: ModeEngine<CricketState> = {
  id: 'cutthroat',
  init: (_format, seats) => newCricket(seats),
  beginVisit: (state) => state,
  applyDart: (state, seat, dart) => {
    const { state: next, counted, won } = applyCricketDart(state, seat, dart, 'cut');
    return { state: next, verdict: { kind: counted ? 'hit' : 'miss' }, visitOver: won, unitWonBy: won ? seat : null, sessionOver: false };
  },
  lights,
  leader: ({ marks, points }) =>
    points.reduce((best, sum, i) => (sum < points[best] || (sum === points[best] && total(marks[i]) > total(marks[best])) ? i : best), 0),
  worth: (state, seat, field) => {
    const index = field.segment === null ? -1 : CRICKET_NUMBERS.indexOf(field.segment);
    if (index < 0) return 0;
    const power = field.ring === 'triple' ? 3 : field.isDouble ? 2 : 1;
    const missing = CLOSED - state.marks[seat][index];
    const others = state.marks.filter((row, i) => i !== seat && row[index] < CLOSED).length;
    const spare = Math.max(0, power - missing) * CRICKET_NUMBERS[index] * others;
    // Schließen schützt vor Punkten. Wer hinten liegt oder fertig ist, muss die anderen beladen.
    const behind = state.points[seat] > Math.min(...state.points) || allClosed(state.marks[seat]);
    return Math.min(power, missing) * (12 + CRICKET_NUMBERS[index]) + spare * (behind ? 1.6 : 0.5);
  }
};
