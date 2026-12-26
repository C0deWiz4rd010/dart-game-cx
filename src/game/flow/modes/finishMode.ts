import { canFinish, isFinishDart } from '../../rules/checkout';
import { streamFor } from '../../rules/rng';
import { applyDart, beginVisit, type OutRule, type X01Visit } from '../../rules/x01';
import type { ModeEngine } from '../modeEngine';

/** Je Finish ein Bereich und die Zahl der Darts, mit denen es zu schaffen sein muss. */
const LEVELS: readonly { from: number; to: number; darts: number }[] = [
  { from: 4, to: 20, darts: 1 },
  { from: 22, to: 40, darts: 1 },
  { from: 41, to: 50, darts: 2 },
  { from: 51, to: 60, darts: 2 },
  { from: 61, to: 70, darts: 2 },
  { from: 71, to: 80, darts: 2 },
  { from: 81, to: 90, darts: 2 },
  { from: 91, to: 100, darts: 2 },
  { from: 101, to: 130, darts: 3 },
  { from: 131, to: 170, darts: 3 }
];
export const FINISH_COUNT = LEVELS.length;

export interface FinishState {
  out: OutRule;
  finishes: number[];
  /** Laufendes Finish, ab 0. */
  round: number;
  solved: number;
  visit: X01Visit;
}

const finishFor = (seed: number, round: number, out: OutRule): number => {
  const { from, to, darts } = LEVELS[round];
  const choices = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((rest) => canFinish(rest, darts, out));
  const roll = streamFor({ matchSeed: seed, leg: 0, visit: round, seat: 0, dart: 0 }, 'mood').next();
  return choices[Math.floor(roll * choices.length)];
};

/** Zehn immer schwerere Finishes für einen Spieler, je eine Aufnahme. Nach dem letzten ist Schluss, einen Sieger gibt es nicht. */
export const finishMode: ModeEngine<FinishState> = {
  id: 'finish',
  init: (format, _seats, seed) => {
    const out = format.out ?? 'double';
    const finishes = LEVELS.map((_, round) => finishFor(seed, round, out));
    return { out, finishes, round: 0, solved: 0, visit: beginVisit(finishes[0]) };
  },
  // Erst hier rückt das nächste Finish nach, damit die Anzeige bis dahin beim geworfenen bleibt.
  beginVisit: (state) => {
    if (state.visit.darts.length === 0) return state;
    const round = state.round + 1;
    return { ...state, round, visit: beginVisit(state.finishes[round]) };
  },
  applyDart: (state, _seat, dart) => {
    const { visit, verdict, visitOver } = applyDart({ start: state.visit.startRest, out: state.out }, state.visit, dart);
    return {
      state: { ...state, visit, solved: state.solved + (verdict.kind === 'checkout' ? 1 : 0) },
      verdict,
      visitOver,
      unitWonBy: null,
      sessionOver: visitOver && state.round === FINISH_COUNT - 1,
      couldFinish: isFinishDart(state.visit.rest, state.out)
    };
  },
  score: ({ solved }) => solved
};
