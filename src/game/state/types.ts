import type { PointMm, Ring } from '../rules/board';

export type GameMode = 'training' | 'score301' | 'score501' | 'challenge';
export type Quality = 'low' | 'medium' | 'high';
export type Handedness = 'right' | 'left';
export type FlightShape = 'kite' | 'slim' | 'delta';
export type BarrelShape = 'straight' | 'torpedo' | 'tapered';
export type TipShape = 'classic' | 'needle' | 'grip';

export interface DartConfig {
  name: string;
  tipShape: TipShape;
  tipLength: number;
  tipColor: string;
  barrelShape: BarrelShape;
  barrelLength: number;
  barrelThickness: number;
  barrelColor: string;
  gripPattern: 'ring' | 'spiral' | 'knurl';
  shaftLength: number;
  shaftColor: string;
  shaftTransparency: number;
  flightShape: FlightShape;
  flightColor: string;
  flightPattern: 'solid' | 'stripe' | 'pulse';
  weight: number;
  stability: number;
  speed: number;
  precision: number;
  forgiveness: number;
}

export interface Settings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  quality: Quality;
  sensitivity: number;
  handedness: Handedness;
  reducedMotion: boolean;
  bustEnabled: boolean;
}

export interface ScoreEntry {
  label: string;
  value: number;
  zone: string;
  quality: 'perfect' | 'great' | 'good' | 'miss';
}

export interface ThrowContext {
  power: number;
  aimX: number;
  aimY: number;
  stability: number;
  straightness: number;
  releaseQuality: number;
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

export interface PersistedState {
  settings: Settings;
  dartConfig: DartConfig;
  tutorialSeen: boolean;
  bestScores: Record<string, number>;
}

export interface GameSnapshot extends PersistedState {
  mode: GameMode;
  modeState: ModeState;
  challenge: ChallengeState;
  scoreHistory: ScoreEntry[];
  visitDarts: string[];
  lastOutcome: ThrowOutcome | null;
  combo: number;
}
