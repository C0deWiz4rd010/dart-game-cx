import type { DartSet } from '../darts/catalogue';
import type { SaveV2 } from '../save/schema';
import { statSources, totals } from './gear';
import { STAT_IDS, type StatId } from './state';

/** Wonach sich Pfeile ordnen lassen: die vier Werte, dazu leicht oder schwer zuerst. */
export type SiftBy = StatId | 'light' | 'heavy';
export const SIFTS: readonly SiftBy[] = [...STAT_IDS, 'light', 'heavy'];

type Owner = Parameters<typeof statSources>[0] & Pick<SaveV2, 'rpg' | 'stats'>;

/** Der Wert, um den es geht, so wie er im Match zählt: mit Schliff, Teilen und Training. */
export const siftValue = (save: Owner, set: DartSet, by: SiftBy): number =>
  by === 'light' || by === 'heavy' ? set.stats.weightG : totals(statSources(save, set))[by];

/** Das Beste zuerst. Bei Gleichstand bleibt die gewohnte Reihenfolge. */
export const siftBy = <T>(items: readonly T[], setOf: (item: T) => DartSet, save: Owner, by: SiftBy | null): T[] => {
  if (by === null) return [...items];
  const sign = by === 'light' ? 1 : -1;
  return items
    .map((item, i) => ({ item, i, value: siftValue(save, setOf(item), by) }))
    .sort((a, b) => sign * (a.value - b.value) || a.i - b.i)
    .map(({ item }) => item);
};
