import { STEEL, type BoardSpec, type PointMm } from '../rules/board';
import type { Rng } from '../rules/rng';
import type { Assist } from './assist';
import { flightMs, landingY, solveAngle } from './ballistics';
import { TUNING, throwParams, type DartStats } from './dartStats';
import { evaluateTiming, type TimingResult } from './timing';

export interface ThrowInput {
  aim: PointMm;
  /** Schwanken aus dem zuletzt gezeigten Bild. Es zählt, was zu sehen war. */
  swayShown: PointMm;
  holdMs: number;
  calibrationMs: number;
  dart: DartStats;
  assist: Assist;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardSpec;
  /** Faktoren aus Training und Eigenart, siehe `rpg/gear.ts`. */
  tweak?: { residual: number; window: number };
}

export interface ThrowBreakdown {
  swayMm: PointMm;
  timingMm: number;
  residualMm: PointMm;
  timing: TimingResult;
}

export interface RawLanding {
  point: PointMm;
  flightMs: number;
  breakdown: ThrowBreakdown;
}

/** Größte Zielhöhe, die ein langsamer Dart noch erreicht, falls jemand weit über die Scheibe zielt. */
const FALLBACK_ANGLE = Math.PI / 4;

export const resolveThrow = (input: ThrowInput, rng: Rng): RawLanding => {
  const params = throwParams(input.dart);
  const { residual, window } = input.tweak ?? { residual: 1, window: 1 };
  const { flightM } = input.board ?? STEEL;
  const timing = evaluateTiming(input.holdMs, input.calibrationMs, params.windowMs * window, input.assist);
  const x = input.aim.x + input.swayShown.x;
  const y = input.aim.y + input.swayShown.y;
  const angle = solveAngle(params.speedMs, y, flightM) ?? FALLBACK_ANGLE;
  const speed = params.speedMs * (1 + TUNING.speedPerMs * timing.effectiveMs);
  const thrown = angle + TUNING.angleRadPerMs * timing.effectiveMs;
  const timingMm = landingY(speed, thrown, flightM) - landingY(params.speedMs, angle, flightM);
  const residualMm = { x: rng.gauss() * params.residualMm * residual, y: rng.gauss() * params.residualMm * residual };
  return {
    point: { x: x + residualMm.x, y: y + timingMm + residualMm.y },
    flightMs: flightMs(speed, thrown, flightM),
    breakdown: { swayMm: input.swayShown, timingMm, residualMm, timing }
  };
};

export interface ThrowNote {
  key: 'perfect' | 'timing' | 'sway' | 'spread';
  ms: number;
  high: boolean;
}

const CLEAN_MM = 5;

/** Nennt den Anteil, der den Dart am weitesten vom Ziel weggebracht hat. */
export const explainThrow = (b: ThrowBreakdown): ThrowNote => {
  const parts = [
    { key: 'timing' as const, mm: Math.abs(b.timingMm), y: b.timingMm },
    { key: 'sway' as const, mm: Math.hypot(b.swayMm.x, b.swayMm.y), y: b.swayMm.y },
    { key: 'spread' as const, mm: Math.hypot(b.residualMm.x, b.residualMm.y), y: b.residualMm.y }
  ];
  const largest = parts.reduce((best, part) => (part.mm > best.mm ? part : best));
  const ms = Math.round(Math.abs(b.timing.errorMs));
  return largest.mm < CLEAN_MM ? { key: 'perfect', ms, high: false } : { key: largest.key, ms, high: largest.y > 0 };
};
