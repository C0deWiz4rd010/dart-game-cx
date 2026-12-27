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
  // Steigungen so gewählt, dass keiner der vier Werte immer am meisten bringt. Prüfen mit tools/balance/dartSets.mjs.
  sway: { base: 23.4, perPoint: -0.18 },
  speed: { base: 5.36, perPoint: 0.05 },
  window: { base: 2, perPoint: 0.55 },
  referenceWeightG: 23,
  angleRadPerMs: -8e-5,
  speedPerMs: -3e-4,
  maxEffectiveMs: 120,
  // Jenseits davon streut der Dart. Sonst wäre viel zu frühes Loslassen mit tieferem Ziel genauer als der Ring.
  scatterMmPerMs: 0.45,
  maxScatterMm: 32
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
  stats: DartStats;
}

/** Frühere Barrel-Typen, `dartSetById` übersetzt sie in Sets. Jeder verteilt dasselbe Budget. Wer eine Stärke will, zahlt an anderer Stelle. */
export const BARREL_TYPES: readonly BarrelType[] = [
  { id: 'allround', stats: { precision: 68, stability: 66, speed: 64, forgiveness: 62, weightG: 23 } },
  { id: 'praezision', stats: { precision: 82, stability: 60, speed: 60, forgiveness: 58, weightG: 22 } },
  { id: 'ruhe', stats: { precision: 60, stability: 80, speed: 58, forgiveness: 62, weightG: 26 } },
  { id: 'tempo', stats: { precision: 62, stability: 64, speed: 76, forgiveness: 58, weightG: 22 } },
  { id: 'gutmuetig', stats: { precision: 58, stability: 62, speed: 60, forgiveness: 80, weightG: 24 } },
  { id: 'kontrolle', stats: { precision: 72, stability: 72, speed: 56, forgiveness: 60, weightG: 24 } }
];
