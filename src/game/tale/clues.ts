import type { SiteId } from '../bar/sites';
import type { CareerState, SaveV2 } from '../save/schema';
import type { ClueStep } from './chapters';
import { SIDE_IDS, sideNow, withSideClue, type SideId } from './sides';
import { taleNow, withClue } from './tale';

// Spuren liegen wie die versteckten Bierdeckel im begehbaren Raum, nur größer und heller.

export interface Clue extends ClueStep {
  /** Gehört zur Geschichte dieses Stammgasts. */
  side?: SideId;
}
type Holder = Pick<SaveV2, 'career' | 'errands'>;

const PREFIX = 'spur:';
/** Kennung im Raum, damit niemand sie mit einem Bierdeckel verwechselt. */
export const clueKey = ({ id }: Pick<ClueStep, 'id'>): string => PREFIX + id;
export const isClueKey = (key: string): boolean => key.startsWith(PREFIX);

/** Was gerade gesucht wird, die große Geschichte zuerst. */
export const openClues = (save: Holder): Clue[] => {
  const now = taleNow(save.career);
  const sides = SIDE_IDS.flatMap((side): Clue[] => {
    const step = sideNow(save, side);
    return step?.kind === 'clue' ? [{ ...step, side }] : [];
  });
  return [...(now?.step.kind === 'clue' && !now.needs ? [now.step] : []), ...sides];
};
export const cluesAt = (save: Holder, site: SiteId): Clue[] => openClues(save).filter((clue) => clue.site === site);

/** Gefunden. `null`, wenn sie gar nicht mehr gesucht wird. */
export const foundClue = (save: Holder, key: string): { career: CareerState; clue: Clue } | null => {
  const clue = openClues(save).find((entry) => clueKey(entry) === key);
  const career = clue && (clue.side ? withSideClue(save, clue.side, clue.id) : withClue(save.career, clue.id));
  return clue && career ? { career, clue } : null;
};
