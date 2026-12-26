import type { BoardId } from '../rules/board';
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

/** Dasselbe für den Automaten: Die Scheibe ist größer, für denselben Schnitt darf mehr streuen. */
export const SOFT_SIGMA_TABLE: readonly { average: number; sigmaMm: number }[] = [
  { average: 20, sigmaMm: 63.2 },
  { average: 28, sigmaMm: 44.3 },
  { average: 36, sigmaMm: 33.2 },
  { average: 45, sigmaMm: 24.8 },
  { average: 57, sigmaMm: 18.7 },
  { average: 75, sigmaMm: 13.8 },
  { average: 90, sigmaMm: 11.1 },
  { average: 105, sigmaMm: 8.7 }
];

/** Außerhalb der Tabelle gilt der jeweilige Randwert. */
export const sigmaForAverage = (average: number, board: BoardId = 'steel'): number => {
  const table = board === 'soft' ? SOFT_SIGMA_TABLE : SIGMA_TABLE;
  const next = table.findIndex((row) => row.average >= average);
  if (next < 0) return table[table.length - 1].sigmaMm;
  if (next === 0) return table[0].sigmaMm;
  const a = table[next - 1];
  const b = table[next];
  return a.sigmaMm + ((average - a.average) / (b.average - a.average)) * (b.sigmaMm - a.sigmaMm);
};

/** Grundstreuung eines Gegners. Die Verschiebung wirkt als Verhältnis, damit seine Eigenheiten eingerechnet bleiben. */
export const rivalSigma = (rival: RivalSpec, strengthOffset: number, board: BoardId = 'steel'): number =>
  ((board === 'soft' ? rival.softSigmaMm : rival.sigmaMm) * sigmaForAverage(rival.strength + strengthOffset, board)) / sigmaForAverage(rival.strength, board);
