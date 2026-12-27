import type { SaveV2 } from '../save/schema';
import { MAX_LEVEL, PLAYER_LEVELS, rpgOf } from './player';
import type { GlowId } from './road';

/** Nach der letzten Stufe zählt die Erfahrung hier weiter. */
const XP_PER_FAME = 500;
const TOP_XP = PLAYER_LEVELS[MAX_LEVEL - 1];

/** Rand um die eigene Stufe auf der Startseite. */
export type Rim = 'bronze' | 'silber' | 'gold' | 'neon';
export interface FameRank {
  fame: number;
  /** Ruhm bringt nur Aussehen: einen Rand oder eine Leuchtfarbe. */
  rim?: Rim;
  glow?: GlowId;
}
export const FAME_RANKS: readonly FameRank[] = [
  { fame: 2, rim: 'bronze' },
  { fame: 8, glow: 'bernstein' },
  { fame: 16, rim: 'silber' },
  { fame: 26, glow: 'polarlicht' },
  { fame: 38, rim: 'gold' },
  { fame: 52, glow: 'mitternacht' },
  { fame: 70, rim: 'neon' }
];
/** Danach gibt es je weitere so viele einen Stern. */
const PER_STAR = 15;
const LAST = FAME_RANKS[FAME_RANKS.length - 1].fame;

type Holder = Pick<SaveV2, 'rpg' | 'stats' | 'career'>;

/** Ruhm aus Ligasaisons und aus der Erfahrung nach Stufe 30. */
export const fameOf = (save: Holder): number => (save.career.season?.fame ?? 0) + Math.floor(Math.max(0, rpgOf(save).xp - TOP_XP) / XP_PER_FAME);

/** Erreichte Ränge samt Sternen, 0 ohne Ruhm. */
export const fameRank = (fame: number): number => FAME_RANKS.filter((rank) => fame >= rank.fame).length + Math.max(0, Math.floor((fame - LAST) / PER_STAR));
export const starsOf = (rank: number): number => Math.max(0, rank - FAME_RANKS.length);
/** Ruhm, den der nächste Rang verlangt. */
export const fameFor = (rank: number): number => (rank <= 0 ? 0 : (FAME_RANKS[rank - 1]?.fame ?? LAST + (rank - FAME_RANKS.length) * PER_STAR));

export const rimOf = (fame: number): Rim | null => {
  const rims = FAME_RANKS.filter((rank) => fame >= rank.fame).flatMap(({ rim }) => rim ?? []);
  return rims[rims.length - 1] ?? null;
};
export const glowFame = (id: string): number | null => FAME_RANKS.find(({ glow }) => glow === id)?.fame ?? null;
