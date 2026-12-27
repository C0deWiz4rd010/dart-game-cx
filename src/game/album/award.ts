import { STAKES, type FeudResult, type Stake } from '../career/feud';
import { isOpponent } from '../career/ladder';
import type { SeasonEnd } from '../career/season';
import type { SaveV2 } from '../save/schema';
import { COASTER_ROWS, COASTERS, coasterById, coastersOf, hasCoaster } from './coasters';
import { fameOf, fameRank } from '../rpg/fame';
import { medalById, newMedals } from './medals';
import { recordOf } from './rivals';

/** Was feierlich überreicht wird. */
export type FeudHonour = { kind: 'feud'; id: string; seed: number; series: [number, number] } & NonNullable<FeudResult['end']>;
export type Honoured = FeudHonour | { kind: 'medal'; id: string } | { kind: 'coaster'; id: string } | { kind: 'row'; row: Award['rows'][number] } | { kind: 'season'; end: SeasonEnd } | { kind: 'fame'; rank: number };

const parseEnd = (value: unknown): Honoured[] => {
  const { division, place, up, coins, fame } = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  return (division === 0 || division === 1 || division === 2) && isCount(place) && place >= 1 && place <= 8 && isCount(coins) && isCount(fame) ? [{ kind: 'season', end: { division, place, up: up === true, coins, fame } }] : [];
};

const parseSeries = (value: unknown): Honoured[] => {
  const { id, won, stake, coins, fame, seed, series } = value as Record<string, unknown>;
  const count = (n: unknown): number => (typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0);
  if (typeof id !== 'string' || !isOpponent(id) || !STAKES.includes(stake as Stake)) return [];
  const [up, down] = Array.isArray(series) ? series.map(count) : [];
  return [{ kind: 'feud', id, won: won === true, stake: stake as Stake, coins: count(coins), fame: count(fame), seed: count(seed), series: [up ?? 0, down ?? 0] }];
};

/** Noch nicht überreichte Ehrungen aus dem Spielstand. */
export const parseUnseen = (value: unknown): Honoured[] =>
  (Array.isArray(value) ? value : []).flatMap((entry): Honoured[] => {
    const { kind, id, row, end, rank } = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>;
    if (kind === 'medal' && medalById(String(id))) return [{ kind, id: String(id) }];
    if (kind === 'coaster' && coasterById(String(id))) return [{ kind, id: String(id) }];
    if (kind === 'fame' && typeof rank === 'number' && rank > 0 && Number.isInteger(rank)) return [{ kind, rank }];
    if (kind === 'season') return parseEnd(end);
    if (kind === 'feud') return parseSeries(entry);
    const { id: rowId, unlock, coins } = (typeof row === 'object' && row !== null ? row : {}) as Record<string, unknown>;
    if (kind !== 'row' || !COASTER_ROWS.some((known) => known.id === rowId)) return [];
    return [{ kind, row: { id: String(rowId), unlock: typeof unlock === 'string' ? unlock : null, coins: typeof coins === 'number' && Number.isFinite(coins) ? coins : 0 } }];
  });

/** Was gerade dazugekommen ist. */
export interface Award {
  save: SaveV2;
  medals: string[];
  coasters: string[];
  /** Voll gewordene Reihen mit dem, was es dafür wirklich gab. */
  rows: { id: string; unlock: string | null; coins: number }[];
  /** Neuer Rang im Ruhm. */
  fame: number | null;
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
  const rank = fameRank(fameOf(next));
  const fame = rank > (save.famed ?? 0) ? rank : null;
  if (fame !== null) next = { ...next, famed: fame };
  return next === save ? null : { save: next, medals, coasters, rows, fame };
};
