import type { ModeEngine, Tint } from '../modeEngine';
import { fieldOf, paint, powerOf, wedge } from './lights';
import { isOpening, newTally, openTally, tallyDart, type Tally } from './rounds';

export const TICTAC_ROUNDS = 12;
/** So viele Marken nehmen ein Feld ein. */
export const TICTAC_MARKS = 3;

/** Die Scheibe ist das Spielfeld: neun Felder von oben links bis unten rechts, in der Mitte das Bull. */
export const TICTAC_CELLS: readonly (readonly number[])[] = [
  [9, 12], [5, 20, 1], [18, 4],
  [8, 11, 14], [25], [13, 6, 10],
  [16, 7], [19, 3, 17], [2, 15]
];
const MIDDLE = 4;
/** Wer nicht beginnt, hat schon Marken in der Mitte. Gemessen mit `tools/balance/firstSeat.mjs`. */
const HEAD_START = 1;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export interface TicTacState extends Tally {
  /** Marken je Feld und Platz. */
  marks: number[][];
  /** Besitzer je Feld, -1 ist frei. */
  owner: number[];
}

const cellOf = (segment: number | null): number => TICTAC_CELLS.findIndex((cell) => cell.includes(segment ?? 0));

/** Das Bull ist klein, deshalb zählt es dort mehr. */
const marksFor = (segment: number | null, power: number): number => (segment === 25 ? power + 1 : power);

const hasLine = (owner: readonly number[], seat: number): boolean => LINES.some((line) => line.every((i) => owner[i] === seat));

/** Drei Marken nehmen ein Feld ein, drei Felder in einer Reihe gewinnen. */
export const ticTacMode: ModeEngine<TicTacState> = {
  id: 'tictac',
  init: (_format, seats) => ({ ...newTally(seats, TICTAC_ROUNDS), marks: TICTAC_CELLS.map(() => Array.from({ length: seats }, () => 0)), owner: TICTAC_CELLS.map(() => -1) }),
  beginVisit: (state, seat) => {
    const next = openTally(state, seat);
    return isOpening(state.rounds) ? { ...next, marks: next.marks.map((row, cell) => (cell === MIDDLE ? row.map((n, i) => (i === seat ? n : HEAD_START)) : row)) } : next;
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const cell = cellOf(field.segment);
    if (cell < 0 || state.owner[cell] >= 0) return tallyDart(state, seat, 0);
    const count = Math.min(TICTAC_MARKS, state.marks[cell][seat] + marksFor(field.segment, powerOf(field)));
    const marks = state.marks.map((row, i) => (i === cell ? row.map((n, k) => (k === seat ? count : n)) : row));
    const owner = count >= TICTAC_MARKS ? state.owner.map((who, i) => (i === cell ? seat : who)) : state.owner;
    const points = state.points.map((_, i) => owner.filter((who) => who === i).length);
    const result = tallyDart({ ...state, marks, owner, points }, seat, 0, { hit: true });
    if (hasLine(owner, seat)) return { ...result, visitOver: true, unitWonBy: seat, sessionOver: true, tied: undefined };
    if (owner.some((who) => who < 0)) return result;
    // Alles besetzt, aber keine Reihe: Es zählen die Felder.
    const best = Math.max(...points);
    const first = points.flatMap((n, i) => (n === best ? [i] : []));
    return { ...result, visitOver: true, unitWonBy: first.length === 1 ? first[0] : null, sessionOver: true, tied: first.length > 1 ? first : undefined };
  },
  // Freie Ecken und die Mitte sind violett, so sieht man die neun Felder.
  lights: ({ owner }) => ({
    targets: [],
    painted: paint(owner.flatMap((who, i): [readonly number[], Tint][] => (who < 0 && i % 2 === 1 ? [] : [[TICTAC_CELLS[i].flatMap(wedge), who < 0 ? 'zone' : who]])))
  }),
  worth: (state, seat, field) => {
    const cell = cellOf(field.segment);
    if (cell < 0 || state.owner[cell] >= 0) return 0;
    const value = LINES.filter((line) => line.includes(cell)).reduce((sum, line) => {
      const others = line.map((i) => state.owner[i]).filter((who) => who >= 0);
      const mine = others.filter((who) => who === seat).length;
      if (mine === others.length) return sum + [1, 4, 30][mine];
      // Zwei Felder desselben Gegners: dazwischen.
      return sum + (mine === 0 && others.length === 2 && others[0] === others[1] ? 15 : 0);
    }, 0.5);
    const missing = TICTAC_MARKS - state.marks[cell][seat];
    return (value * Math.min(missing, marksFor(field.segment, powerOf(field)))) / missing;
  },
  leader: ({ points }) => points.indexOf(Math.max(...points))
};
