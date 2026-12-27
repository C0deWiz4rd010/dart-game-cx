import { bestRoute, setupTarget } from '../rules/checkout';
import type { FieldId } from '../rules/board';
import { DARTS_PER_VISIT, type OutRule } from '../rules/x01';
import type { MatchState } from './matchFlow';
import type { FinishState } from './modes/finishMode';
import type { X01State } from './modes/x01Mode';

/** Rest, verbleibende Darts und Schlussregel, sofern der Modus einen Finish-Weg kennt. */
export const restOf = (state: MatchState, seat: number): { rest: number; out: OutRule } | null => {
  if (state.format.mode === 'x01') {
    const { rests, cfg } = state.mode as X01State;
    return { rest: rests[seat], out: cfg.out };
  }
  if (state.format.mode === 'finish') {
    const { visit, out } = state.mode as FinishState;
    return { rest: visit.rest, out };
  }
  return null;
};

export const dartsLeft = (state: MatchState): number => DARTS_PER_VISIT - state.visitDarts.length;

/** Feld, das der Hinweis über der Scheibe als nächstes nennt. `null`, wenn dort gerade keines steht. */
export const planField = (state: MatchState): FieldId | null => {
  const open = state.playoff ? null : restOf(state, state.seat);
  if (!open) return null;
  const left = dartsLeft(state);
  const route = bestRoute(open.rest, left, open.out);
  if (route) return route.darts[0];
  return left === 1 && state.format.mode === 'x01' ? setupTarget(open.rest, open.out) : null;
};
