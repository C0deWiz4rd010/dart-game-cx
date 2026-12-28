import type { FieldId } from '../rules/board';
import { openings } from '../rules/checkout';
import { isShut, type X01State } from './modes/x01Mode';
import type { MatchState } from './matchFlow';
import { dartsLeft, planField, planRoute, restOf } from './rest';

/** Was vom Checkout auf der Scheibe leuchtet. Fehlt die Einstellung, ist es alles. */
export type FinishLight = 'all' | 'next' | 'off';
export const FINISH_LIGHTS: readonly FinishLight[] = ['all', 'next', 'off'];

export interface FinishMarks {
  /** Das Feld für diesen Dart. */
  now: FieldId;
  /** Der Rest des Wegs. */
  later: readonly FieldId[];
  /** Andere Felder, mit denen es genauso schnell geht. */
  also: readonly FieldId[];
}

/** Mehr als das verwirrt auf der Scheibe eher, als dass es hilft. */
const MOST_OTHERS = 3;
const ON_THE_LINE = ['aiming', 'flight', 'landed'];

/** Zählen nur Doppel, gibt es höchstens ein Feld, das jetzt beendet. */
const onlyDouble = (rest: number): FinishMarks | null => (rest === 50 || (rest <= 40 && rest % 2 === 0) ? { now: rest === 50 ? 'D25' : `D${rest / 2}`, later: [], also: [] } : null);

/** Felder für den Menschen, der gerade wirft. `null`, solange nichts auszumachen ist. */
export const finishMarks = (state: MatchState, light: FinishLight): FinishMarks | null => {
  const { mode } = state.format;
  if (light === 'off' || (mode !== 'x01' && mode !== 'finish') || state.playoff) return null;
  if (state.seats[state.seat].kind !== 'human' || !ON_THE_LINE.includes(state.phase) || state.outcome?.visitOver) return null;
  if (mode === 'x01' && (state.mode as X01State).only) return onlyDouble((state.mode as X01State).visit.rest);
  if (mode === 'x01' && isShut(state.mode as X01State, state.seat)) return null;
  const now = planField(state);
  const aim = restOf(state, state.seat);
  if (!now || !aim) return null;
  const route = planRoute(state);
  if (light === 'next' || !route) return { now, later: [], also: [] };
  const later = [...new Set(route.slice(1))].filter((id) => id !== now);
  const also = openings(aim.rest, dartsLeft(state), aim.out).filter((id) => id !== now && !later.includes(id)).slice(0, MOST_OTHERS);
  return { now, later, also };
};
