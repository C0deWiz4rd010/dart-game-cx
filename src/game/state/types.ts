import type { PointMm, Ring } from '../rules/board';

export type GameMode = 'training' | 'score301' | 'score501' | 'challenge';
export type FlightShape = 'kite' | 'slim' | 'delta';
export type BarrelShape = 'straight' | 'torpedo' | 'tapered';
export type TipShape = 'classic' | 'needle' | 'grip';

/** Aussehen eines Darts. Die Werte für den Wurf gehören zum Barrel-Typ in `throw/dartStats.ts`. */
export interface DartConfig {
  tipShape: TipShape;
  tipColor: string;
  barrelShape: BarrelShape;
  barrelColor: string;
  gripPattern: 'ring' | 'spiral' | 'knurl';
  shaftColor: string;
  shaftTransparency: number;
  flightShape: FlightShape;
  flightColor: string;
  flightPattern: 'solid' | 'stripe' | 'pulse';
}

export interface ScoreEntry {
  label: string;
  value: number;
  zone: string;
  quality: 'perfect' | 'great' | 'good' | 'miss';
}

export interface ThrowOutcome {
  /** Trefferpunkt in mm. */
  position: PointMm;
  score: number;
  zone: string;
  label: string;
  quality: 'perfect' | 'great' | 'good' | 'miss';
  ring: Ring;
  segment: number | null;
}

export interface ChallengeState {
  targetLabel: string;
  targetScore: number;
  targetSegment: number | null;
  timeLeft: number;
  throwsLeft: number;
  streak: number;
}

export interface ModeState {
  scoreLeft: number | null;
  currentScore: number;
  throwsLeftInTurn: number;
  round: number;
}

export interface GameSnapshot {
  mode: GameMode;
  modeState: ModeState;
  challenge: ChallengeState;
  scoreHistory: ScoreEntry[];
  visitDarts: string[];
}
