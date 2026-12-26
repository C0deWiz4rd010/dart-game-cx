import { SEGMENTS, SOFT, segmentAngle, type BoardSpec, type Field, type PointMm } from './board';

// Löcher der Lochscheibe. Blender bekommt dieselbe Liste, deshalb steckt ein Pfeil immer in einem Loch, das man auch sieht.

/** Abstand der Löcher von Mitte zu Mitte, ungefähr. */
const PITCH_MM = 5.6;
/** So viel Rand bleibt zwischen Steg und Lochmitte. */
const MARGIN_MM = 2.2;
export const HOLE_R_MM = 1.75;

export interface Hole extends PointMm {
  readonly field: Field;
}

/** `count` gleichmäßig verteilte Stellen von `from` bis `to`, eine einzelne liegt in der Mitte. */
const spread = (from: number, to: number): number[] => {
  const steps = Math.max(0, Math.floor((to - from) / PITCH_MM + 0.25));
  return steps === 0 ? [(from + to) / 2] : Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
};

const buildHoles = (board: BoardSpec): Hole[] => {
  const { mm } = board;
  const inset = mm.wireWidth / 2 + MARGIN_MM;
  const holes: Hole[] = [];
  const put = (r: number, a: number): void => {
    const p = { x: Math.cos(a) * r, y: Math.sin(a) * r };
    holes.push({ ...p, field: board.fieldAt(p) });
  };
  const circle = (r: number): void => {
    const count = Math.max(1, Math.floor((2 * Math.PI * r) / PITCH_MM));
    for (let i = 0; i < count; i += 1) put(r, Math.PI / 2 + (i / count) * 2 * Math.PI);
  };
  put(0, 0);
  circle(mm.bull - inset);
  for (const r of spread(mm.bull + inset, mm.outerBull - inset)) circle(r);

  const bands: [number, number][] = [
    [mm.outerBull, mm.tripleInner],
    [mm.tripleInner, mm.tripleOuter],
    [mm.tripleOuter, mm.doubleInner],
    [mm.doubleInner, mm.doubleOuter]
  ];
  for (const [inner, outer] of bands) {
    for (const r of spread(inner + inset, outer - inset)) {
      // Auf dem Bogen bleibt links und rechts derselbe Rand wie an den Ringen.
      const half = Math.PI / 20 - Math.asin(Math.min(1, inset / r));
      if (half < 0) continue;
      for (let i = 0; i < SEGMENTS.length; i += 1) {
        for (const along of spread(-half * r, half * r)) put(r, segmentAngle(i) + along / r);
      }
    }
  }
  return holes;
};

export const HOLES: readonly Hole[] = buildHoles(SOFT);

const byField = new Map<Field, Hole[]>();
for (const hole of HOLES) byField.set(hole.field, [...(byField.get(hole.field) ?? []), hole]);

/** Nächstes freies Loch. Mit `field` nur in diesem Feld. `null`, wenn dort keines mehr frei ist. */
export const nearestHole = (p: PointMm, taken: readonly PointMm[], gapMm: number, field: Field | null): Hole | null => {
  let best: Hole | null = null;
  let far = Infinity;
  for (const hole of field ? (byField.get(field) ?? []) : HOLES) {
    const d = Math.hypot(hole.x - p.x, hole.y - p.y);
    if (d < far && taken.every((other) => Math.hypot(hole.x - other.x, hole.y - other.y) >= gapMm)) [best, far] = [hole, d];
  }
  return best;
};
