import { choose } from '../../../i18n/lang';
import type { FigureId } from '../../../game/characters/figures';
import type { Beat, Say } from '../../../game/tale/script';

/** Wer mitkommt, wenn die Szene auswärts spielt. `among` sind die, für die es Texte gibt. */
export const palOf = <T extends FigureId>(corner: FigureId | undefined, among: readonly T[]): T => among.find((id) => id === corner) ?? among[0];

export const NAMES = choose({ heinz: 'Heinz', mia: 'Mia', kalle: 'Kalle', enno: 'Enno', violetta: 'Violetta', rex: 'Rex', selma: 'Dr. Frost' }, { heinz: 'Harry', mia: 'Mia', kalle: 'Charlie', enno: 'Enoch', violetta: 'Violet', rex: 'Rex', selma: 'Dr Frost' });

/** Sätze, die nur unter einer Bedingung fallen. */
export const only = (when: boolean, ...beats: Beat[]): Beat[] => (when ? beats : []);

type Line = string | Omit<Say, 'who'>;
/** Derselbe Augenblick, von jedem anders kommentiert. */
export const says = <T extends FigureId>(who: T, lines: Record<T, Line>, rest: Omit<Say, 'who' | 'text'> = {}): Say => {
  const line = lines[who];
  return { ...rest, ...(typeof line === 'string' ? { text: line } : line), who };
};

/** Nachhall einer früheren Antwort. Von mehreren zählt die erste, die zutrifft. */
export const echo = (flags: ReadonlySet<string>, lines: Record<string, Say | readonly Say[]>): Say[] => {
  const found = Object.entries(lines).find(([flag]) => flags.has(flag))?.[1];
  return found === undefined ? [] : Array.isArray(found) ? [...(found as readonly Say[])] : [found as Say];
};
