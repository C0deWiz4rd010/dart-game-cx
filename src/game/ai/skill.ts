import type { RivalSpec } from './roster';

/** Schnitt bei 501 mit Doppel-Out und die Streuung dazu, ohne Eigenheiten. Gelöst mit tools/balance/solveSigma.mjs. */
export const SIGMA_TABLE: readonly { average: number; sigmaMm: number }[] = [
  { average: 20, sigmaMm: 53.2 },
  { average: 28, sigmaMm: 38.4 },
  { average: 36, sigmaMm: 28.9 },
  { average: 45, sigmaMm: 22 },
  { average: 57, sigmaMm: 16.7 },
  { average: 75, sigmaMm: 12.4 },
  { average: 90, sigmaMm: 9.9 },
  { average: 105, sigmaMm: 7.9 }
];

/** Außerhalb der Tabelle gilt der jeweilige Randwert. */
export const sigmaForAverage = (average: number): number => {
  const next = SIGMA_TABLE.findIndex((row) => row.average >= average);
  if (next < 0) return SIGMA_TABLE[SIGMA_TABLE.length - 1].sigmaMm;
  if (next === 0) return SIGMA_TABLE[0].sigmaMm;
  const a = SIGMA_TABLE[next - 1];
  const b = SIGMA_TABLE[next];
  return a.sigmaMm + ((average - a.average) / (b.average - a.average)) * (b.sigmaMm - a.sigmaMm);
};

/** Grundstreuung eines Gegners. Die Verschiebung wirkt als Verhältnis, damit seine Eigenheiten eingerechnet bleiben. */
export const rivalSigma = (rival: RivalSpec, strengthOffset: number): number =>
  (rival.sigmaMm * sigmaForAverage(rival.strength + strengthOffset)) / sigmaForAverage(rival.strength);
