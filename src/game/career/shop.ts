import { GESTURE_IDS } from '../characters/gestures';
import type { SaveV2 } from '../save/schema';
import { partById } from '../rpg/parts';
import { UNLOCKS, isAvailable, isUnlocked, priceOf, type Unlock } from './career';

/** Regale im Laden. Flights stehen mit ihren Mustern für sich, Spitzen und Schäfte teilen sich eins. */
export const SHELF_IDS = ['set', 'teil', 'flight', 'outfit', 'geste', 'deko'] as const;
export type ShelfId = (typeof SHELF_IDS)[number];

/** `owned`: gehört dir, `ready`: das Geld reicht, `short`: es fehlen Münzen, `locked`: erst muss etwas geschafft sein. */
export type GoodState = 'owned' | 'ready' | 'short' | 'locked';

export interface Good {
  /** Kennung wie in `UNLOCKS`. */
  id: string;
  /** Kennung ohne die Art davor. */
  key: string;
  shelf: ShelfId;
  state: GoodState;
  price: number;
  /** Münzen, die noch fehlen. */
  missing: number;
  needs: Unlock['needs'];
  /** Eine Belohnung kommt von selbst, kaufen kann man sie nicht. */
  isPrize: boolean;
  /** Seit dem letzten Besuch dazugekommen. */
  isNew: boolean;
}

type Shopper = Pick<SaveV2, 'career' | 'wallet' | 'rpg' | 'stats' | 'shopSeen'>;

export const shelfOf = (id: string): ShelfId => {
  const [kind, key] = id.split(':');
  return kind === 'druck' || kind === 'farbe' || (kind === 'teil' && partById(key)?.kind === 'flight') ? 'flight' : (kind as ShelfId);
};

export const goodOf = (save: Shopper, unlock: Unlock): Good => {
  const { career, wallet, shopSeen } = save;
  const price = priceOf(save, unlock);
  const missing = Math.max(price - wallet.coins, 0);
  const isPrize = unlock.price === 0;
  const state = isUnlocked(wallet, unlock.id) ? 'owned' : isPrize || !isAvailable(career, unlock) ? 'locked' : missing > 0 ? 'short' : 'ready';
  return {
    id: unlock.id, key: unlock.id.split(':')[1], shelf: shelfOf(unlock.id), state, price, missing, needs: unlock.needs, isPrize,
    // Beim allerersten Besuch wäre sonst alles neu.
    isNew: shopSeen !== undefined && (state === 'ready' || state === 'short') && !shopSeen.includes(unlock.id)
  };
};

const RANK: Record<GoodState, number> = { ready: 0, short: 1, locked: 2, owned: 3 };

/** Ein Regal, vorn das, was man gleich mitnehmen kann, dann nach dem Preis. */
export const shelf = (save: Shopper, id: ShelfId): Good[] => {
  const goods = UNLOCKS.filter((unlock) => shelfOf(unlock.id) === id).map((unlock) => goodOf(save, unlock));
  const place = (good: Good): number => (id === 'geste' ? GESTURE_IDS.indexOf(good.key as never) : good.price * 1000 + UNLOCKS.findIndex((unlock) => unlock.id === good.id));
  return goods.sort((a, b) => RANK[a.state] - RANK[b.state] || place(a) - place(b));
};

/** Was seit dem letzten Besuch dazugekommen ist. */
export const newGoods = (save: Shopper): Good[] => UNLOCKS.map((unlock) => goodOf(save, unlock)).filter(({ isNew }) => isNew);

/** Alles, was dieses Regal jetzt anbietet, gilt als gesehen. */
export const seenShelf = (save: Shopper, id: ShelfId): string[] => {
  const known = save.shopSeen ?? UNLOCKS.filter((unlock) => isAvailable(save.career, unlock)).map((unlock) => unlock.id);
  const here = UNLOCKS.filter((unlock) => shelfOf(unlock.id) === id && isAvailable(save.career, unlock)).map((unlock) => unlock.id);
  return [...new Set([...known, ...here])];
};
