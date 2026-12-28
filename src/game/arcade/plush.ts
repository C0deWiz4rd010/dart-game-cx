/** Die zwölf Plüschtiere im Greifautomaten. `r` ist die halbe Dicke in Zentimetern, `tier` sagt, wie selten sie im Kasten liegen. */
export type PlushId = 'krake' | 'hai' | 'pommes' | 'kaktus' | 'donut' | 'geist' | 'hund' | 'drache' | 'pilz' | 'ente' | 'zwanzig' | 'fledermaus';

export interface Plush {
  id: PlushId;
  r: number;
  tier: 0 | 1 | 2;
}

export const PLUSH: readonly Plush[] = [
  { id: 'krake', r: 6.4, tier: 0 }, { id: 'pommes', r: 6, tier: 0 }, { id: 'donut', r: 6.2, tier: 0 }, { id: 'geist', r: 6.2, tier: 0 }, { id: 'pilz', r: 6.2, tier: 0 }, { id: 'ente', r: 6, tier: 0 },
  { id: 'hai', r: 6.6, tier: 1 }, { id: 'kaktus', r: 6, tier: 1 }, { id: 'hund', r: 6.6, tier: 1 }, { id: 'zwanzig', r: 6.6, tier: 1 },
  { id: 'drache', r: 7, tier: 2 }, { id: 'fledermaus', r: 6, tier: 2 }
];
/** Reihenfolge im Bilderbogen `pluesch.webp`, wie `TOYS` in tools/blender/pluesch.py. */
export const PLUSH_SHEET: readonly PlushId[] = ['krake', 'hai', 'pommes', 'kaktus', 'donut', 'geist', 'hund', 'drache', 'pilz', 'ente', 'zwanzig', 'fledermaus'];
export const PLUSH_POINTS = [1000, 2000, 5000] as const;

/** Was man schon hat, mit Anzahl. */
export type Shelf = Partial<Record<PlushId, number>>;

export const plushById = (id: PlushId): Plush => PLUSH.find((one) => one.id === id) as Plush;

export const parseShelf = (value: unknown): Shelf => {
  if (typeof value !== 'object' || value === null) return {};
  const raw = value as Record<string, unknown>;
  return Object.fromEntries(PLUSH.flatMap(({ id }) => {
    const count = raw[id];
    return typeof count === 'number' && Number.isFinite(count) && count >= 1 ? [[id, Math.min(Math.floor(count), 999)]] : [];
  }));
};
