import type { AssistId } from '../throw/assist';
import type { MatchState } from './matchFlow';

// Seegang in der Hafenkneipe: Jede vierte Runde wiegt sich der Boden, für alle Plätze gleich. Er hängt nur am Zählwerk, so kommt er nach dem Fortsetzen genauso.

const EVERY = 4;
/** So viel mehr schwankt die Hand eines Menschen und so viel breiter streut eine Figur. */
const SWAY = 0.2;
const SPREAD = 0.07;
/** „Locker“ und „Ruhig“ spüren nur die Hälfte, wie beim Druck. */
const SOFT: readonly AssistId[] = ['locker', 'ruhig'];

type Sea = Pick<MatchState, 'format' | 'seats' | 'visitNo' | 'playoff'>;

/** Wiegt sich der Boden in dieser Aufnahme? */
export const isSwell = ({ format, seats, visitNo, playoff }: Sea): boolean => format.swell === true && !playoff && Math.floor(visitNo / seats.length) % EVERY === EVERY - 1;
/** Beginnt der Seegang genau mit dieser Aufnahme? */
export const swellBegins = (state: Sea): boolean => isSwell(state) && state.visitNo % state.seats.length === 0;

export const onSwell = <T extends { sway: number }>(tweak: T, state: Sea, assist: AssistId): T =>
  isSwell(state) ? { ...tweak, sway: tweak.sway * (1 + SWAY * (SOFT.includes(assist) ? 0.5 : 1)) } : tweak;
export const swellSpread = (state: Sea): number => (isSwell(state) ? 1 + SPREAD : 1);
