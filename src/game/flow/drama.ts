import { canFinish } from '../rules/checkout';
import type { MatchState } from './matchFlow';
import type { X01State } from './modes/x01Mode';

/** Wie sehr diese Aufnahme das Match entscheiden kann: 0 gar nicht, 1 schon mit dem ersten Dart. Alleine gibt es nichts zu entscheiden. */
export const tensionOf = ({ format, mode, seats, seat, unitsWon, unitsToWin }: MatchState): number => {
  if (format.mode !== 'x01' || seats.length < 2 || unitsWon[seat] < unitsToWin - 1) return 0;
  const rest = (mode as X01State).rests[seat];
  const out = format.out ?? 'double';
  return canFinish(rest, 1, out) ? 1 : canFinish(rest, 3, out) ? 0.6 : 0;
};
