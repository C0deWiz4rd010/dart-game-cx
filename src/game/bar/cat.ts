import type { Spot } from './floor';

/** Was der Kater gerade tut. */
export type CatDoing = 'schlaeft' | 'sitzt' | 'putzt' | 'liegt';

/** Lieblingsplatz. `y` ist die Fläche, auf der er liegt, `hop` der Punkt am Boden davor. */
export interface CatSpot extends Spot {
  id: 'tresen' | 'hocker' | 'boden' | 'wurf' | 'ofen';
  y: number;
  heading: number;
  hop: Spot;
  doing: readonly CatDoing[];
}

/** Gemessen am gebauten Raum. Der Tresen ist sein Stammplatz, zu erkennen am Seufzen des Wirts. */
export const CAT_SPOTS: readonly CatSpot[] = [
  { id: 'tresen', x: 1.98, z: 4.94, y: 1.121, heading: Math.PI + 0.5, hop: { x: 2.28, z: 4.22 }, doing: ['schlaeft', 'schlaeft', 'sitzt'] },
  { id: 'hocker', x: 2.8, z: 4.47, y: 0.645, heading: Math.PI - 0.5, hop: { x: 3.06, z: 4.18 }, doing: ['sitzt', 'putzt'] },
  { id: 'boden', x: 1.35, z: 3.05, y: 0, heading: 3.4, hop: { x: 1.35, z: 3.05 }, doing: ['putzt', 'sitzt'] },
  { id: 'wurf', x: -1.2, z: 1.35, y: 0, heading: -2.6, hop: { x: -1.2, z: 1.35 }, doing: ['sitzt', 'liegt'] },
  { id: 'ofen', x: 2.95, z: 0.85, y: 0, heading: -0.7, hop: { x: 2.95, z: 0.85 }, doing: ['putzt', 'schlaeft'] }
];

/** So lange bleibt er etwa, je nach Laune. */
const STAY_MS: Record<CatDoing, readonly [number, number]> = { schlaeft: [45000, 90000], liegt: [25000, 50000], sitzt: [14000, 28000], putzt: [10000, 18000] };

export interface CatPlan {
  spot: CatSpot;
  doing: CatDoing;
  ms: number;
}

/** Wohin er als Nächstes geht. Zweimal hintereinander derselbe Platz wäre langweilig, und wo jemand steht, geht er nicht hin. */
export const nextNap = (last: CatSpot['id'] | null, random: () => number, isFree: (spot: CatSpot) => boolean = () => true): CatPlan => {
  const choice = CAT_SPOTS.filter((spot) => spot.id !== last && isFree(spot));
  const list = choice.length > 0 ? choice : CAT_SPOTS.slice(0, 1);
  // Der Tresen zählt doppelt.
  const lots = list.flatMap((spot) => (spot.id === 'tresen' ? [spot, spot] : [spot]));
  const spot = lots[Math.floor(random() * lots.length)] ?? lots[0];
  const doing = spot.doing[Math.floor(random() * spot.doing.length)] ?? 'sitzt';
  const [from, to] = STAY_MS[doing];
  return { spot, doing, ms: from + random() * (to - from) };
};

/** So nah muss man für eine Streicheleinheit heran. Auf dem Tresen reicht man über die Hocker. */
export const PET_M = 0.72;
/** Nach so vielen Streicheleinheiten legt er einem etwas vor die Füße. Neun, wie die Leben. */
export const PETS_FOR_GIFT = 9;
