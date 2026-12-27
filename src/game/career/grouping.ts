import type { PointMm } from '../rules/board';
import type { ThrowBreakdown } from '../throw/resolveThrow';

/** Summen eines Monats. Daraus folgen Mitte und Streuung, ohne einen einzigen Wurf aufzuheben. */
export interface MonthGroup {
  month: string;
  n: number;
  x: number;
  y: number;
  xx: number;
  yy: number;
  xy: number;
}

/** Wie weit die eigenen Darts neben dem Ziel landen, dieser Monat und der letzte davor mit Würfen. */
export interface Grouping {
  now: MonthGroup;
  before: MonthGroup | null;
}

/** Ein verrissener Dart soll das Bild eines Monats nicht bestimmen. */
const MAX_MM = 80;
/** Weniger Würfe sagen noch nichts. */
export const ENOUGH_DARTS = 30;
/** Radius um die Mitte, in dem bei gleichmäßiger Streuung zwei von drei Darts landen. */
export const TWO_THIRDS = Math.sqrt(2 * Math.log(3));

/** Abstand vom gemeinten Punkt. Gemeint ist, worauf beim Ausholen gezielt wurde. */
export const offTarget = ({ swayMm, leftMm = swayMm, timingMm, residualMm }: Pick<ThrowBreakdown, 'swayMm' | 'leftMm' | 'timingMm' | 'residualMm'>): PointMm => ({
  x: leftMm.x + residualMm.x,
  y: leftMm.y + timingMm + residualMm.y
});

const empty = (month: string): MonthGroup => ({ month, n: 0, x: 0, y: 0, xx: 0, yy: 0, xy: 0 });
const tenth = (value: number): number => Math.round(value * 10) / 10;

export const withOffset = (old: Grouping | undefined, off: PointMm, day: string): Grouping => {
  const month = day.slice(0, 7);
  const same = old?.now.month === month;
  const now = same ? old.now : empty(month);
  const far = Math.hypot(off.x, off.y);
  const k = far > MAX_MM ? MAX_MM / far : 1;
  const [x, y] = [off.x * k, off.y * k];
  return {
    now: { month, n: now.n + 1, x: tenth(now.x + x), y: tenth(now.y + y), xx: tenth(now.xx + x * x), yy: tenth(now.yy + y * y), xy: tenth(now.xy + x * y) },
    before: same ? old.before : old ? old.now : null
  };
};

export interface Shape {
  n: number;
  /** Mitte der Treffer, gemessen vom Ziel. */
  mean: PointMm;
  /** Halbachsen der Ellipse mit zwei von drei Darts, die längere zuerst. */
  axes: readonly [number, number];
  /** Drehung der längeren Achse in Grad, gegen den Uhrzeigersinn. */
  angle: number;
  /** Streuung je Achse. */
  sigma: PointMm;
}

/** `null`, solange es zu wenige Darts sind. */
export const shapeOf = (group: MonthGroup | null | undefined, least = ENOUGH_DARTS): Shape | null => {
  if (!group || group.n < Math.max(least, 2)) return null;
  const { n } = group;
  const mean = { x: group.x / n, y: group.y / n };
  const xx = Math.max(group.xx / n - mean.x ** 2, 0);
  const yy = Math.max(group.yy / n - mean.y ** 2, 0);
  const xy = group.xy / n - mean.x * mean.y;
  const mid = (xx + yy) / 2;
  const diff = Math.hypot((xx - yy) / 2, xy);
  const axis = (value: number): number => TWO_THIRDS * Math.sqrt(Math.max(value, 0));
  return { n, mean, axes: [axis(mid + diff), axis(mid - diff)], angle: (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI, sigma: { x: Math.sqrt(xx), y: Math.sqrt(yy) } };
};

/** Größe eines Wurfbilds als eine Zahl: Radius des Kreises mit gleicher Fläche. */
export const sizeOf = ({ axes }: Shape): number => Math.sqrt(axes[0] * axes[1]);

export type Finding = { key: 'low' | 'high' | 'left' | 'right'; mm: number } | { key: 'tall' } | { key: 'tighter' | 'wider'; mm: number; was: number };

/** Unter so vielen Millimetern Versatz lohnt kein Rat. */
const CLEAR_MM = 3;

/** Das Auffälligste am Wurfbild, oder `null`, wenn nichts klar genug ist. */
export const findingOf = (now: Shape, before: Shape | null): Finding | null => {
  // Der Versatz muss größer sein, als der Zufall ihn bei so vielen Darts macht.
  const clear = (mean: number, sigma: number): boolean => Math.abs(mean) >= Math.max(CLEAR_MM, (3 * sigma) / Math.sqrt(now.n));
  const { mean, sigma } = now;
  const up = clear(mean.y, sigma.y);
  if (up && Math.abs(mean.y) >= Math.abs(mean.x)) return { key: mean.y > 0 ? 'high' : 'low', mm: Math.abs(mean.y) };
  if (clear(mean.x, sigma.x)) return { key: mean.x > 0 ? 'right' : 'left', mm: Math.abs(mean.x) };
  if (sigma.y > 1.5 * sigma.x) return { key: 'tall' };
  if (before) {
    const [mm, was] = [sizeOf(now), sizeOf(before)];
    if (mm < 0.88 * was) return { key: 'tighter', mm, was };
    if (mm > 1.14 * was) return { key: 'wider', mm, was };
  }
  return null;
};

const parseGroup = (value: unknown): MonthGroup | null => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof MonthGroup, unknown>>;
  const { month } = raw;
  const read = (key: 'n' | 'x' | 'y' | 'xx' | 'yy' | 'xy'): number => (typeof raw[key] === 'number' && Number.isFinite(raw[key]) ? raw[key] : 0);
  const n = Math.round(read('n'));
  if (typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month) || n < 1 || n > 1e6) return null;
  return { month, n, x: read('x'), y: read('y'), xx: Math.max(read('xx'), 0), yy: Math.max(read('yy'), 0), xy: read('xy') };
};

export const parseGrouping = (value: unknown): Grouping | undefined => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as { now?: unknown; before?: unknown };
  const now = parseGroup(raw.now);
  return now ? { now, before: parseGroup(raw.before) } : undefined;
};
