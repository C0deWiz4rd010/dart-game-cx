import { CLOCK_NUMBERS, type ClockState } from '../flow/modes/clockMode';
import { STEEL, type FieldId } from '../rules/board';
import { CLOSED, CRICKET_NUMBERS, closedByOthers, type CricketState } from '../rules/cricket';
import type { SettledThrow } from '../throw/settleLanding';
import { moodFactor, throwAt, type BotThrow } from './planDart';
import { rivalSigma } from './skill';

export interface MarksPlan {
  field: FieldId;
  /** Der andere steht kurz vor dem Sieg. */
  threatened: boolean;
}

/** Außen ist das Segment am breitesten, und jedes seiner Felder zählt. */
export const planClock = ({ done }: ClockState, seat: number): MarksPlan => {
  const wanted = CLOCK_NUMBERS[done[seat]];
  return {
    field: wanted === 25 ? 'D25' : `S${wanted}`,
    threatened: done.some((count, i) => i !== seat && count >= CLOCK_NUMBERS.length - 2)
  };
};

/** Wer zurückliegt, punktet auf seiner höchsten Zahl, die der andere noch offen hat. Sonst wird von oben geschlossen. */
export const planCricket = (state: CricketState, seat: number): MarksPlan => {
  const mine = state.marks[seat];
  const indices = CRICKET_NUMBERS.map((_, i) => i);
  const open = indices.filter((i) => mine[i] < CLOSED);
  const scoring = indices.filter((i) => !closedByOthers(state, seat, i));
  const behind = state.points[seat] < Math.max(...state.points);
  const index = behind ? (scoring.find((i) => mine[i] >= CLOSED) ?? scoring[0] ?? open[0]) : open[0];
  const wanted = CRICKET_NUMBERS[index];
  // Für die letzte Marke ohne Aussicht auf Punkte genügt das breite Einfachfeld.
  const single = mine[index] === CLOSED - 1 && !scoring.includes(index);
  return {
    field: wanted === 25 ? 'D25' : `${single ? 'S' : 'T'}${wanted}`,
    threatened: state.marks.some((marks, i) => i !== seat && marks.filter((count) => count < CLOSED).length <= 1)
  };
};

/** Wirft mit derselben Streuung wie bei x01, nur das Ziel kommt aus dem Modus. */
export const planMarksDart = (input: BotThrow, { field, threatened }: MarksPlan): SettledThrow => {
  const { rival, strengthOffset } = input;
  const calm = threatened ? 1 - rival.traits.clutch : 1;
  return throwAt(input, (input.board ?? STEEL).aimPoint(field), rivalSigma(rival, strengthOffset, input.board?.id) * moodFactor(input) * calm);
};
