import { BARREL_START, TIP_PROFILES, FLIGHT_LENGTH, type Profile } from '../three/dartShape';
import { BARREL_OUTLINES, FLIGHT_SHAPES, SHAFT_SHAPES, type DartSet } from './catalogue';

// Fertige Form eines Sets. Spielmodell und Blender-Werkstatt lesen beide von hier, damit die gebackenen Bilder genau passen.

/** Ein Ring des Drehkörpers: Abstand zur Spitze, Radius und dessen Steigung. */
export interface Station {
  d: number;
  r: number;
  slope: number;
}

export interface DartForm {
  /** Spitze, Barrel und Schaft als ein Drehkörper. */
  body: Station[];
  /** Spitze, Beginn und Ende des Barrels, Ende des Schafts. */
  stops: readonly [number, number, number, number];
  flightStart: number;
  /** Umriss eines Flügels mit runden Ecken, Länge ab `flightStart`. */
  wing: Profile;
  length: number;
}

/** Anteil der Textur je Abschnitt. Das Barrel bekommt am meisten, dort sitzt das feine Muster. */
export const BODY_U = [0, 0.1, 0.75, 1] as const;

/** So weit steckt der Flight im Schaft. */
const SLOT = 0.007;
const CORNER = 0.003;
const FLAT_ENOUGH = 1.2e-5;

export const bodyU = (stops: DartForm['stops'], d: number): number => {
  const i = d <= stops[1] ? 0 : d <= stops[2] ? 1 : 2;
  return BODY_U[i] + ((d - stops[i]) / (stops[i + 1] - stops[i])) * (BODY_U[i + 1] - BODY_U[i]);
};

/** Rundet einen Umriss, ohne über seine Punkte hinauszuschwingen. Gerade Stücke bleiben gerade. */
const smooth = (points: Profile): Station[] => {
  const secants = points.slice(1).map(([d, r], i) => (r - points[i][1]) / (d - points[i][0]));
  const knots = points.map(([d, r], i): Station => {
    const before = secants[Math.max(i - 1, 0)];
    const after = secants[Math.min(i, secants.length - 1)];
    return { d, r, slope: before * after <= 0 ? 0 : (2 * before * after) / (before + after) };
  });
  const between = (a: Station, b: Station, t: number): Station => {
    const h = b.d - a.d;
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      d: a.d + h * t,
      r: (2 * t3 - 3 * t2 + 1) * a.r + (t3 - 2 * t2 + t) * h * a.slope + (3 * t2 - 2 * t3) * b.r + (t3 - t2) * h * b.slope,
      slope: ((6 * t2 - 6 * t) * (a.r - b.r)) / h + (3 * t2 - 4 * t + 1) * a.slope + (3 * t2 - 2 * t) * b.slope
    };
  };
  return knots.flatMap((a, i) => {
    const b = knots[i + 1];
    if (!b) return [a];
    const bulge = Math.max(...[0.25, 0.5, 0.75].map((t) => Math.abs(between(a, b, t).r - (a.r + (b.r - a.r) * t))));
    const steps = bulge < FLAT_ENOUGH ? 1 : bulge < 6 * FLAT_ENOUGH ? 2 : 4;
    return [a, ...Array.from({ length: steps - 1 }, (_, k) => between(a, b, (k + 1) / steps))];
  });
};

/** Ersetzt jede Ecke durch einen kleinen Bogen. Anfang und Ende liegen an der Achse und bleiben stehen. */
const rounded = (outline: Profile): Profile =>
  outline.flatMap(([x, y], i): Profile => {
    const before = outline[i - 1];
    const after = outline[i + 1];
    if (!before || !after) return [[x, y]];
    const towards = ([a, b]: readonly [number, number]): [number, number] => {
      const length = Math.hypot(a - x, b - y);
      const k = Math.min(CORNER / length, 0.4);
      return [x + (a - x) * k, y + (b - y) * k];
    };
    const from = towards(before);
    const to = towards(after);
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [0, 1].map((axis) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * [x, y][axis] + t * t * to[axis]) as [number, number]);
  });

/** `soft` tauscht die Stahlspitze gegen eine aus Kunststoff. Länge und Schwerpunkt bleiben gleich. */
export const dartForm = (set: DartSet, soft = false): DartForm => {
  const barrel: Profile = BARREL_OUTLINES[set.barrel.outline];
  const barrelEnd = barrel[barrel.length - 1][0];
  const shaft: Profile = SHAFT_SHAPES[set.shaft.shape];
  const flightStart = barrelEnd + set.shaft.lengthMm / 1000;
  const end = flightStart + SLOT + 0.0005;
  const body = smooth([
    ...TIP_PROFILES[soft ? 'soft' : set.tip.shape].filter(([d]) => d < BARREL_START),
    ...barrel,
    ...shaft.slice(1).map(([share, r]) => [barrelEnd + share * (flightStart - barrelEnd), r] as const),
    [flightStart + SLOT, 0.0026],
    [end, 0.0002]
  ]);
  return { body, stops: [0, BARREL_START, barrelEnd, end], flightStart, wing: rounded(FLIGHT_SHAPES[set.flight.shape]), length: flightStart + FLIGHT_LENGTH };
};
