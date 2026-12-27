import type { SetStats } from '../darts/setStats';

/** Erfahrung, ab der ein Dart-Set die Stufe erreicht. Ein Leg 501 bringt rund 60. */
export const SET_LEVELS = [0, 60, 180, 400, 750, 1250, 1950, 2900, 4200, 6000] as const;
export const MAX_SET_LEVEL = SET_LEVELS.length;

/** Folgt allein aus der Statistik. So zählen auch alle Würfe von früher mit. */
export const setXp = ({ darts, trebles, doublesHit, bull, count180, legs }: SetStats): number =>
  darts + 3 * trebles + 4 * doublesHit + 3 * bull + 25 * count180 + 20 * legs;

export interface LevelProgress {
  level: number;
  xp: number;
  /** Beginn dieser und der nächsten Stufe, am Ende `null`. */
  from: number;
  to: number | null;
}

export const progressIn = (levels: readonly number[], xp: number): LevelProgress => {
  let level = 1;
  while (level < levels.length && xp >= levels[level]) level += 1;
  return { level, xp, from: levels[level - 1], to: levels[level] ?? null };
};

export const setLevel = (stats: SetStats | undefined): LevelProgress => progressIn(SET_LEVELS, stats ? setXp(stats) : 0);

/** Schliffpunkte gibt es auf den Stufen 2, 4, 6 und 8. */
export const polishPoints = (level: number): number => Math.min(4, Math.floor(level / 2));
export const MAX_POLISH_PER_STAT = 2;
export const FINISH_LEVEL = 5;
export const TRAIT_LEVEL = 7;
/** Hier wird die Eigenart einmal stärker. */
export const TRAIT_UP_LEVEL = 9;
export const MASTER_LEVEL = 10;
