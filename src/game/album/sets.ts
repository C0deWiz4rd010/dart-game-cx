import { UNLOCKS, isUnlocked, type Unlock } from '../career/career';
import { DART_SETS } from '../darts/catalogue';
import type { SaveV2 } from '../save/schema';
import { CARD_IDS, cardOpponent } from './rivals';

export const RARITIES = ['gewoehnlich', 'ungewoehnlich', 'selten', 'episch', 'legendaer'] as const;
export type Rarity = (typeof RARITIES)[number];

export const unlockOf = (setId: string): Unlock | null => UNLOCKS.find(({ id }) => id === `set:${setId}`) ?? null;

/** Beschreibt nur die Herkunft. Mehr Punkte hat ein seltenes Set nie. */
export const rarityOf = (setId: string): Rarity => {
  const unlock = unlockOf(setId);
  if (!unlock) return 'gewoehnlich';
  if (unlock.price === 0) return ['cup', 'krone', 'liga'].includes(unlock.needs) ? 'legendaer' : 'selten';
  return unlock.price < 200 ? 'ungewoehnlich' : unlock.price < 300 ? 'selten' : 'episch';
};

export const isCollected = ({ wallet }: Pick<SaveV2, 'wallet'>, setId: string): boolean => isUnlocked(wallet, `set:${setId}`);

export const setShare = (save: Pick<SaveV2, 'wallet'>): number => DART_SETS.filter(({ id }) => isCollected(save, id)).length / DART_SETS.length;

/** Wer mit diesem Set wirft. */
export const throwersOf = (setId: string): string[] => CARD_IDS.filter((id) => cardOpponent(id).dart === setId);
