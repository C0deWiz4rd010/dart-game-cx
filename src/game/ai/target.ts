import { STEEL, fieldById, type BoardId, type BoardSpec, type Field, type PointMm } from '../rules/board';
import { bestRoute, setupTarget } from '../rules/checkout';
import type { OutRule } from '../rules/x01';
import type { RivalTraits } from './roster';

const CELL_MM = 4;
/** Zellen je Achse vom Bull bis über den Doppelring hinaus. */
const halfOf = ({ mm }: BoardSpec): number => Math.floor(mm.doubleOuter / CELL_MM) + 1;

interface ScoreGrid {
  size: number;
  cells: Float64Array;
  /** Mitte einer Zeile oder Spalte in mm. */
  at(index: number): number;
}

const grids = new Map<BoardId, ScoreGrid>();

/** Mittlere Punktzahl je Zelle aus vier Proben, damit die schmalen Ringe nicht durchs Raster fallen. */
const buildScoreGrid = (board: BoardSpec): ScoreGrid => {
  const half = halfOf(board);
  const size = 2 * half + 1;
  const at = (index: number): number => (index - half) * CELL_MM;
  const cells = new Float64Array(size * size);
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        cells[row * size + col] += board.fieldAt({ x: at(col) + dx, y: at(row) + dy }).score / 4;
      }
    }
  }
  return { size, cells, at };
};

const gridOf = (board: BoardSpec): ScoreGrid => {
  const grid = grids.get(board.id) ?? buildScoreGrid(board);
  grids.set(board.id, grid);
  return grid;
};

/** Ein Durchgang der Gauß-Glättung entlang der Zeilen, Ergebnis gespiegelt. Zweimal angewendet stimmt die Lage wieder. */
const blurAndTranspose = (cells: Float64Array, size: number, kernel: readonly number[]): Float64Array => {
  const reach = kernel.length - 1;
  const result = new Float64Array(size * size);
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      let sum = 0;
      for (let k = Math.max(0, col - reach); k <= Math.min(size - 1, col + reach); k += 1) {
        sum += cells[row * size + k] * kernel[Math.abs(k - col)];
      }
      result[col * size + row] = sum;
    }
  }
  return result;
};

const findBestAim = (sigmaMm: number, board: BoardSpec): PointMm => {
  const { size, cells, at } = gridOf(board);
  // Ein gemeinsamer Faktor ändert die Lage des Maximums nicht, deshalb bleibt der Kern ohne Normierung.
  const reach = Math.ceil((3 * sigmaMm) / CELL_MM);
  const kernel = Array.from({ length: reach + 1 }, (_, i) => Math.exp(-((i * CELL_MM) ** 2) / (2 * sigmaMm * sigmaMm)));
  const expected = blurAndTranspose(blurAndTranspose(cells, size, kernel), size, kernel);
  let best = 0;
  expected.forEach((value, i) => {
    if (value > expected[best]) best = i;
  });
  // Scheitel der Parabel durch die Nachbarzellen: genauer als das Raster, ohne es zu verfeinern.
  const shift = (step: number): number => {
    const [before, peak, after] = [expected[best - step], expected[best], expected[best + step]];
    return ((before - after) / (2 * (before - 2 * peak + after))) * CELL_MM;
  };
  return { x: at(best % size) + shift(1), y: at(Math.floor(best / size)) + shift(size) };
};

const aims = new Map<string, PointMm>();

/** Zielpunkt mit der höchsten erwarteten Punktzahl bei dieser Streuung. Auf halbe Millimeter gerundet und gemerkt. */
export const bestScoringAim = (sigmaMm: number, board: BoardSpec = STEEL): PointMm => {
  const rounded = Math.max(2, Math.round(sigmaMm * 2) / 2);
  const key = `${board.id}:${rounded}`;
  let aim = aims.get(key);
  if (!aim) {
    aim = findBestAim(rounded, board);
    aims.set(key, aim);
  }
  return aim;
};

export interface TargetInput {
  rest: number;
  dartsLeft: 1 | 2 | 3;
  out: OutRule;
  /** Doppel-In: Vorher zählt nichts. */
  shut?: boolean;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardSpec;
}

export interface Target {
  aim: PointMm;
  field: Field;
}

/** Ab hier kann kein einzelner Dart mehr überwerfen, auch T20 lässt mindestens 2 stehen. */
const SAFE_REST = 62;

/** Bis zu welchem Rest ein Spieler dieser Streuung einen Finish-Weg plant und mit wie vielen Darts. */
const planning = (sigmaMm: number): { rest: number; darts: number } => {
  if (sigmaMm < 17) return { rest: 170, darts: 3 };
  return { rest: sigmaMm < 22 ? 100 : SAFE_REST - 1, darts: 2 };
};

export const chooseTarget = (s: TargetInput, sigmaMm: number, scoringAim: RivalTraits['scoringAim']): Target => {
  const board = s.board ?? STEEL;
  const fieldTarget = (id: string): Target => ({ aim: board.aimPoint(id), field: fieldById(id) });
  if (s.shut) return fieldTarget('D20');
  const plan = planning(sigmaMm);
  if (s.rest <= plan.rest) {
    const first = bestRoute(s.rest, Math.min(s.dartsLeft, plan.darts), s.out)?.darts[0];
    const setup = s.rest < SAFE_REST ? setupTarget(s.rest, s.out) : null;
    // Das Bull ist klein. Mit weiteren Darts in der Hand ist ein gestelltes Doppel der bessere Weg.
    const bullTooEarly = s.dartsLeft > 1 && first === 'D25' && setup !== null;
    const id = bullTooEarly ? setup : (first ?? setup);
    if (id) return fieldTarget(id);
    // In dieser Aufnahme geht nichts mehr. So bleibt nach dem Triple meist ein Doppel und auch nach dem Einfachfeld ein gerader Rest.
    if (s.out !== 'single' && s.rest <= 100) return fieldTarget(s.rest % 2 === 0 ? 'T20' : 'T19');
  }
  if (scoringAim === 'T20') return fieldTarget('T20');
  const aim = bestScoringAim(sigmaMm, board);
  return { aim, field: board.fieldAt(aim) };
};
