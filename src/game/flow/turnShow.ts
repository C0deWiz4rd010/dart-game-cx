import { DARTS_PER_VISIT } from '../rules/x01';

export type TurnStyle = 'full' | 'compact';

/** Was im Zug des Gegners vor der Kamera passiert. */
export type ShotId = 'aim' | 'rival' | 'impact' | 'reaction' | 'compact';

export interface TurnPace {
  /** Zeit vom Aufstellen bis zum Loslassen, beim ersten Dart mit Auftritt. */
  firstMs: number;
  nextMs: number;
  /** So lange bleibt der Einschlag stehen. */
  landedMs: number;
  visitEndMs: number;
}

export const PACE: Record<TurnStyle, TurnPace> = {
  full: { firstMs: 1500, nextMs: 800, landedMs: 350, visitEndMs: 1400 },
  compact: { firstMs: 420, nextMs: 330, landedMs: 110, visitEndMs: 370 }
};

export const TURN_LIMIT_MS: Record<TurnStyle, number> = { full: 7000, compact: 3000 };

export interface StyleInput {
  /** Aufnahmen dieses Gegners im laufenden Match, ab 0. */
  visit: number;
  canFinish: boolean;
  /** Weniger Bewegung und schwache Geräte zeigen immer die kurze Fassung. */
  calm: boolean;
}

/** Voll inszeniert werden nur der erste Zug und Finish-Chancen, sonst zieht sich das Match. */
export const turnStyle = ({ visit, canFinish, calm }: StyleInput): TurnStyle => (!calm && (visit === 0 || canFinish) ? 'full' : 'compact');

/** Dauer einer ganzen Aufnahme, wenn niemand vorspult. */
export const turnMs = (style: TurnStyle, flightsMs: readonly number[]): number => {
  const pace = PACE[style];
  return (
    pace.firstMs +
    (Math.min(flightsMs.length, DARTS_PER_VISIT) - 1) * pace.nextMs +
    flightsMs.reduce((sum, ms) => sum + ms + pace.landedMs, 0) +
    pace.visitEndMs
  );
};
