// Alle Stellschrauben des Wurfgefühls. Zahlen beruhen auf Annahmen, bis ein Test am Handy sie bestätigt.

export interface DartStats {
  precision: number;
  stability: number;
  speed: number;
  forgiveness: number;
  weightG: number;
}

export interface ThrowParams {
  /** Reststreuung je Achse (Standardabweichung). */
  residualMm: number;
  /** Ausschlag des Schwankens. */
  swayMm: number;
  speedMs: number;
  /** Zeitfehler, der noch folgenlos bleibt. */
  windowMs: number;
}

export const TUNING = {
  residual: { base: 6.5, perPoint: -0.09 },
  sway: { base: 26, perPoint: -0.28 },
  speed: { base: 5.6, perPoint: 0.04 },
  window: { base: 8, perPoint: 0.28 },
  referenceWeightG: 23,
  angleRadPerMs: -8e-5,
  speedPerMs: -3e-4,
  maxEffectiveMs: 120
} as const;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const above40 = (value: number): number => clamp(value, 40, 90) - 40;

export const throwParams = (d: DartStats): ThrowParams => {
  const weight = Math.sqrt(TUNING.referenceWeightG / clamp(d.weightG, 18, 28));
  return {
    residualMm: TUNING.residual.base + TUNING.residual.perPoint * above40(d.precision),
    swayMm: (TUNING.sway.base + TUNING.sway.perPoint * above40(d.stability)) * weight,
    speedMs: (TUNING.speed.base + TUNING.speed.perPoint * above40(d.speed)) * weight,
    windowMs: TUNING.window.base + TUNING.window.perPoint * above40(d.forgiveness)
  };
};

export const STAT_BUDGET = 260;

export interface BarrelType {
  id: string;
  shape: 'straight' | 'torpedo' | 'tapered';
  stats: DartStats;
}

/** Jeder Typ verteilt dasselbe Budget. Wer eine Stärke will, zahlt an anderer Stelle. */
export const BARREL_TYPES: readonly BarrelType[] = [
  { id: 'allround', shape: 'straight', stats: { precision: 68, stability: 66, speed: 64, forgiveness: 62, weightG: 23 } },
  { id: 'praezision', shape: 'tapered', stats: { precision: 82, stability: 60, speed: 60, forgiveness: 58, weightG: 22 } },
  { id: 'ruhe', shape: 'torpedo', stats: { precision: 60, stability: 80, speed: 58, forgiveness: 62, weightG: 26 } },
  { id: 'tempo', shape: 'straight', stats: { precision: 64, stability: 58, speed: 82, forgiveness: 56, weightG: 20 } },
  { id: 'gutmuetig', shape: 'torpedo', stats: { precision: 58, stability: 62, speed: 60, forgiveness: 80, weightG: 24 } },
  { id: 'kontrolle', shape: 'tapered', stats: { precision: 72, stability: 72, speed: 56, forgiveness: 60, weightG: 24 } }
];

export const barrelById = (id: string): BarrelType => BARREL_TYPES.find((type) => type.id === id) ?? BARREL_TYPES[0];
