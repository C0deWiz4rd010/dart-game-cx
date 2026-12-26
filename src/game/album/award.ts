import type { SaveV2 } from '../save/schema';
import { COASTER_ROWS, COASTERS, coastersOf, hasCoaster } from './coasters';
import { newMedals } from './medals';
import { recordOf } from './rivals';

/** Was gerade dazugekommen ist. */
export interface Award {
  save: SaveV2;
  medals: string[];
  coasters: string[];
  /** Voll gewordene Reihen mit dem, was es dafür wirklich gab. */
  rows: { id: string; unlock: string | null; coins: number }[];
}

const isEarned = (save: SaveV2, { source }: (typeof COASTERS)[number]): boolean => {
  if (source.kind === 'gast') return recordOf(save, source.who).won > 0;
  if (source.kind !== 'lohn') return false;
  const [have, goal] = source.progress(save);
  return have >= goal;
};

/** Legt einen gefundenen Bierdeckel zu den anderen. */
export const withCoaster = (save: SaveV2, id: string, day: string): SaveV2 => {
  const { found, paid } = coastersOf(save);
  return id in found ? save : { ...save, coasters: { paid, found: { ...found, [id]: day } } };
};

/** Verleiht alles, was verdient und noch nicht vermerkt ist: erst Bierdeckel, dann volle Reihen, dann Orden. `null`, wenn sich nichts ändert. */
export const settle = (save: SaveV2, day: string): Award | null => {
  const coasters = COASTERS.filter((entry) => !hasCoaster(save, entry.id) && isEarned(save, entry)).map(({ id }) => id);
  let next = coasters.reduce((sum, id) => withCoaster(sum, id, day), save);
  const { found, paid } = coastersOf(next);
  const rows = COASTER_ROWS.filter(({ id, coasters: all }) => !paid.includes(id) && all.every((entry) => entry.id in found)).map(({ id, prize }) => {
    const unlock = prize.unlock !== null && !next.wallet.unlocked.includes(prize.unlock) ? prize.unlock : null;
    return { id, unlock, coins: unlock === null ? prize.coins : 0 };
  });
  if (rows.length > 0) {
    next = {
      ...next,
      coasters: { found, paid: [...paid, ...rows.map(({ id }) => id)] },
      wallet: { coins: next.wallet.coins + rows.reduce((sum, { coins }) => sum + coins, 0), unlocked: [...next.wallet.unlocked, ...rows.flatMap(({ unlock }) => (unlock ? [unlock] : []))] }
    };
  }
  const medals = newMedals(next);
  if (medals.length > 0) next = { ...next, achievements: { ...next.achievements, ...Object.fromEntries(medals.map((id) => [id, day])) } };
  return next === save ? null : { save: next, medals, coasters, rows };
};
