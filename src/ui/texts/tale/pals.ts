import type { FigureId } from '../../../game/characters/figures';
import type { Say } from '../../../game/tale/script';

/** Wer mitkommt, wenn die Szene auswärts spielt. `among` sind die, für die es Texte gibt. */
export const palOf = <T extends FigureId>(corner: FigureId | undefined, among: readonly T[]): T => among.find((id) => id === corner) ?? among[0];

type Line = string | Omit<Say, 'who'>;
/** Derselbe Augenblick, von jedem anders kommentiert. */
export const says = <T extends FigureId>(who: T, lines: Record<T, Line>, rest: Omit<Say, 'who' | 'text'> = {}): Say => {
  const line = lines[who];
  return { ...rest, ...(typeof line === 'string' ? { text: line } : line), who };
};
