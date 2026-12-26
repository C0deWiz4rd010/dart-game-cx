import { fieldById, type Field } from './board';
import type { ScoredDart } from './x01';

/** Gewertete Zahlen, 25 steht für das Bull. */
export const CRICKET_NUMBERS: readonly number[] = [20, 19, 18, 17, 16, 15, 25];
/** So viele Marken schließen eine Zahl. */
export const CLOSED = 3;

export interface CricketState {
  /** Marken je Platz und Zahl, Reihenfolge wie in `CRICKET_NUMBERS`, höchstens 3. */
  marks: number[][];
  points: number[];
}

/** `cut` ist Cut-Throat: Die Punkte bekommen alle, die eine Zahl noch offen haben, und wenig ist gut. */
export type CricketKind = 'normal' | 'cut';

export const newCricket = (seats: number): CricketState => ({
  marks: Array.from({ length: seats }, () => CRICKET_NUMBERS.map(() => 0)),
  points: Array.from({ length: seats }, () => 0)
});

const marksOf = (field: Field): number => {
  if (field.ring === 'triple') return 3;
  return field.isDouble ? 2 : 1;
};

export const closedByOthers = (state: CricketState, seat: number, index: number): boolean =>
  state.marks.every((marks, i) => i === seat || marks[index] >= CLOSED);

export const allClosed = (marks: readonly number[]): boolean => marks.every((count) => count >= CLOSED);

/**
 * Drei Marken schließen eine Zahl. Jede weitere bringt ihren Wert, solange ein anderer sie noch offen hat.
 * Es gewinnt, wer alles geschlossen hat und nach Punkten nicht zurückliegt.
 */
export const applyCricketDart = (
  state: CricketState,
  seat: number,
  dart: ScoredDart,
  kind: CricketKind = 'normal'
): { state: CricketState; counted: boolean; won: boolean } => {
  const field = fieldById(dart.fieldId);
  const index = field.segment === null ? -1 : CRICKET_NUMBERS.indexOf(field.segment);
  if (index < 0) return { state, counted: false, won: false };

  const before = state.marks[seat][index];
  const total = before + marksOf(field);
  const after = Math.min(CLOSED, total);
  const scored = closedByOthers(state, seat, index) ? 0 : (total - after) * CRICKET_NUMBERS[index];
  const marks = state.marks.map((row, i) => (i === seat ? row.map((count, k) => (k === index ? after : count)) : row));
  const gets = (i: number): boolean => (kind === 'cut' ? i !== seat && state.marks[i][index] < CLOSED : i === seat);
  const points = state.points.map((sum, i) => (gets(i) ? sum + scored : sum));
  return {
    state: { marks, points },
    counted: after > before || scored > 0,
    won: allClosed(marks[seat]) && points[seat] === (kind === 'cut' ? Math.min(...points) : Math.max(...points))
  };
};
