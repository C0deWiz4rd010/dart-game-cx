import type { SaveV2 } from '../save/schema';
import { PLUSH, plushById, type PlushId, type Shelf } from './plush';
import { arcadeOf, ROLL } from './purse';

/** Was an Lottes Gewinntheke einmal zu haben ist. Dieselben Kennungen stehen mit `needs: 'lose'` in `UNLOCKS`. */
export const PRIZES = [
  { id: 'farbe:neon', tickets: 25 },
  { id: 'druck:pixel', tickets: 40 },
  { id: 'geste:lotte', tickets: 50 },
  { id: 'deko:pluesch', tickets: 70 }
] as const;
export type PrizeId = (typeof PRIZES)[number]['id'];

/** Ein Plüschtier nach Wahl. Seltene kosten mehr. */
export const WISH_TICKETS = [20, 35, 60] as const;
/** Eine Rolle Spielmarken. */
export const ROLL_TICKETS = 20;

/** Was man eintauschen möchte: ein Preis, ein Wunschtier oder eine Rolle Marken. */
export type Swap = { prize: PrizeId } | { toy: PlushId } | 'rolle';

export const ticketsOf = (swap: Swap): number => {
  if (swap === 'rolle') return ROLL_TICKETS;
  return 'toy' in swap ? WISH_TICKETS[plushById(swap.toy).tier] : (PRIZES.find(({ id }) => id === swap.prize)?.tickets ?? Infinity);
};

/** Diese Tiere fehlen noch. */
export const missingToys = (shelf: Shelf = {}): PlushId[] => PLUSH.filter(({ id }) => !shelf[id]).map(({ id }) => id);

const isGone = (save: Pick<SaveV2, 'arcade' | 'wallet'>, swap: Swap): boolean =>
  swap !== 'rolle' && ('toy' in swap ? Boolean(save.arcade?.plush?.[swap.toy]) : save.wallet.unlocked.includes(swap.prize));

/** Tauscht Lose ein. `false`, wenn sie nicht reichen oder man es schon hat. */
export const redeem = (save: Pick<SaveV2, 'arcade' | 'wallet'>, swap: Swap, day: string): boolean => {
  const state = arcadeOf(save, day);
  const price = ticketsOf(swap);
  if (state.tickets < price || isGone(save, swap)) return false;
  const paid = { ...state, tickets: state.tickets - price };
  if (swap === 'rolle') save.arcade = { ...paid, tokens: paid.tokens + ROLL.tokens };
  else if ('toy' in swap) save.arcade = { ...paid, plush: { ...paid.plush, [swap.toy]: 1 } };
  else {
    save.arcade = paid;
    save.wallet = { ...save.wallet, unlocked: [...save.wallet.unlocked, swap.prize] };
  }
  return true;
};
