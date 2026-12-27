import type { PointMm } from '../rules/board';
import type { Rng } from '../rules/rng';

export interface SwayPhases {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

const FADE_IN_MS = 400;

export const swayPhases = (rng: Rng): SwayPhases => {
  const turn = (): number => rng.next() * Math.PI * 2;
  return { x1: turn(), x2: turn(), y1: turn(), y2: turn() };
};

/** Anfangs unruhig, dann ruhig, nach vier Sekunden wird der Arm müde. */
const envelope = (t: number, tired: number): number => Math.min(1 + 1.2 * Math.exp(-t / 0.35) + Math.max(t - tired, 0) * 0.25, 2.2);

/** So weit zurück reicht die Spur am Fadenkreuz. */
const TRAIL_MS = 750;

/** Wo die Hand zuletzt war, neueste zuerst. Gerechnet statt mitgeschrieben, also immer genau das echte Schwanken. */
export const swayTrail = (holdMs: number, amplitudeMm: number, p: SwayPhases, tiredMs = 4000, points = 26): PointMm[] =>
  Array.from({ length: points }, (_, i) => swayAt(holdMs - (i * TRAIL_MS) / (points - 1), amplitudeMm, p, tiredMs));

export const swayAt = (holdMs: number, amplitudeMm: number, p: SwayPhases, tiredMs = 4000): PointMm => {
  const t = Math.max(holdMs, 0) / 1000;
  const k = Math.min(Math.max(holdMs, 0) / FADE_IN_MS, 1);
  const a = amplitudeMm * envelope(t, tiredMs / 1000) * k * k * (3 - 2 * k);
  const wave = (hz: number, phase: number): number => Math.sin(2 * Math.PI * hz * t + phase);
  return {
    x: a * (0.7 * wave(0.43, p.x1) + 0.3 * wave(1.07, p.x2)),
    y: a * (0.7 * wave(0.31, p.y1) + 0.3 * wave(0.89, p.y2))
  };
};
