import { ALL_FIELDS, MISS_FIELD, STEEL, type BoardId, type BoardSpec, type Field, type PointMm } from '../rules/board';
import type { SettledThrow } from '../throw/settleLanding';
import { moodFactor, throwAt, type BotThrow } from './planDart';
import { rivalSigma } from './skill';

const CELL_MM = 6;
/** Vier Proben je Zelle, damit die schmalen Ringe nicht durchs Raster fallen. */
const PROBES = [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]] as const;
const FIELDS: readonly Field[] = [MISS_FIELD, ...ALL_FIELDS];

interface FieldGrid {
  half: number;
  size: number;
  /** Nummer in `FIELDS` je Probe. */
  fields: Uint8Array;
}

const grids = new Map<BoardId, FieldGrid>();

const gridOf = (board: BoardSpec): FieldGrid => {
  const ready = grids.get(board.id);
  if (ready) return ready;
  const half = Math.floor(board.mm.doubleOuter / CELL_MM) + 1;
  const size = 2 * half + 1;
  const index = new Map(FIELDS.map(({ id }, i) => [id, i]));
  const fields = new Uint8Array(size * size * PROBES.length);
  for (let i = 0; i < size * size; i += 1) {
    PROBES.forEach(([dx, dy], k) => {
      const { id } = board.fieldAt({ x: ((i % size) - half) * CELL_MM + dx, y: (Math.floor(i / size) - half) * CELL_MM + dy });
      fields[i * PROBES.length + k] = index.get(id) ?? 0;
    });
  }
  const grid = { half, size, fields };
  grids.set(board.id, grid);
  return grid;
};

const blur = (cells: Float64Array, size: number, kernel: readonly number[]): Float64Array => {
  const reach = kernel.length - 1;
  const out = new Float64Array(size * size);
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      let sum = 0;
      for (let k = Math.max(0, col - reach); k <= Math.min(size - 1, col + reach); k += 1) sum += cells[row * size + k] * kernel[Math.abs(k - col)];
      out[col * size + row] = sum;
    }
  }
  return out;
};

export interface BestAim {
  aim: PointMm;
  /** Erwarteter Wert dort. */
  value: number;
}

/** Dieselbe Lage kommt oft wieder, vor allem in Modi mit festen Zielen. */
const known = new Map<string, BestAim>();
const MOST_KNOWN = 400;

/** Wohin man bei dieser Streuung zielt, wenn jedes Feld seinen eigenen Wert hat. Die Streuung zählt auf ganze Millimeter. */
export const bestAim = (worth: (field: Field) => number, sigmaMm: number, board: BoardSpec = STEEL): BestAim => {
  const values = FIELDS.map(worth);
  const sigma = Math.max(2, Math.round(sigmaMm));
  const key = `${board.id}:${sigma}:${values.join()}`;
  const old = known.get(key);
  if (old) return old;
  const found = findAim(values, sigma, board);
  if (known.size >= MOST_KNOWN) known.clear();
  known.set(key, found);
  return found;
};

/** Niemand zielt absichtlich neben die Felder. */
const inside = (i: number, half: number, size: number, { mm }: BoardSpec): boolean => Math.hypot((i % size) - half, Math.floor(i / size) - half) * CELL_MM <= mm.doubleOuter;

const findAim = (values: readonly number[], sigmaMm: number, board: BoardSpec): BestAim => {
  const { half, size, fields } = gridOf(board);
  // Außerhalb des Rasters liegt überall „daneben“. Darum zählt nur, was ein Feld darüber hinaus bringt.
  const cells = new Float64Array(size * size);
  for (let i = 0; i < fields.length; i += 1) cells[i >> 2] += (values[fields[i]] - values[0]) / PROBES.length;
  const reach = Math.ceil((3 * sigmaMm) / CELL_MM);
  const raw = Array.from({ length: reach + 1 }, (_, i) => Math.exp(-((i * CELL_MM) ** 2) / (2 * sigmaMm * sigmaMm)));
  const total = raw.reduce((sum, value, i) => sum + (i === 0 ? value : 2 * value), 0);
  const kernel = raw.map((value) => value / total);
  const expected = blur(blur(cells, size, kernel), size, kernel);
  // Wo nichts zu holen ist, geht es wenigstens zur Mitte.
  let best = half * size + half;
  expected.forEach((value, i) => {
    if (value > expected[best] + 1e-9 && inside(i, half, size, board)) best = i;
  });
  return { aim: { x: ((best % size) - half) * CELL_MM, y: (Math.floor(best / size) - half) * CELL_MM }, value: expected[best] + values[0] };
};

const spreadOf = (input: BotThrow): number => rivalSigma(input.rival, input.strengthOffset, input.board?.id) * moodFactor(input);

export const planWorthDart = (input: BotThrow, worth: (field: Field) => number): SettledThrow => {
  const spread = spreadOf(input);
  return throwAt(input, bestAim(worth, spread, input.board).aim, spread);
};

/** Lohnt der nächste Dart im Mittel nicht mehr, wird gesichert. */
export const banksNow = (input: BotThrow, worth: (field: Field) => number): boolean => bestAim(worth, spreadOf(input), input.board).value <= 0;
