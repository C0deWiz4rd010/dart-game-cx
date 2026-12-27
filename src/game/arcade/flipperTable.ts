/**
 * Der Tisch von „Kometenjagd“ in Zentimetern. x läuft nach rechts, y die Schräge hinauf, zwischen den Flipperfingern liegt x = 0.
 * Aus denselben Zahlen baut `tools/blender/flipper.py` das Modell. Was man sieht, ist genau das, woran die Kugel abprallt.
 */
export type Pt = readonly [x: number, y: number];

export const BALL_R = 1.35;
export const LEFT = -23.5;
export const RIGHT = 28.5;
export const TOP = 110;
/** Mitte und Radius des großen Bogens hinten. */
export const ARC = { x: 2.5, y: 84, r: 26 } as const;
/** Abschussbahn ganz rechts. */
export const LANE = { x: 26.5, half: 2, rest: 9 } as const;

export interface Rail {
  points: readonly Pt[];
  r: number;
  bounce: number;
  /** Geschlossene Inseln bekommen im Modell einen Deckel. */
  closed?: boolean;
  /** Klappe: lässt nur nach oben durch. */
  oneWay?: boolean;
}

const arc: Pt[] = Array.from({ length: 25 }, (_, i) => [ARC.x + ARC.r * Math.cos((i / 24) * Math.PI), ARC.y + ARC.r * Math.sin((i / 24) * Math.PI)]);
const mirror = (points: readonly Pt[]): Pt[] => points.map(([x, y]): Pt => [-x, y]).reverse();

/** Führung zwischen Außen- und Innenbahn, unten hinein in den Flipperfinger. */
const guide: Pt[] = [[-19.4, 33], [-19.4, 21.2], [-10.9, 15.9]];
/** Vorsprung mit den Buchstaben. Er lenkt auch ab, was die Außenbahn herunterkommt. */
const bank: Pt[] = [[LEFT, 60], [-21.2, 54], [-21.2, 37], [LEFT, 33.5]];

export const RAILS: readonly Rail[] = [
  { points: [[RIGHT, -4], ...arc, [LEFT, -4]], r: 0, bounce: 0.45 },
  { points: bank, r: 0, bounce: 0.5 },
  { points: mirror(bank), r: 0, bounce: 0.5 },
  { points: guide, r: 0.35, bounce: 0.4 },
  { points: mirror(guide), r: 0.35, bounce: 0.4 },
  // Trennwand zur Abschussbahn, oben mit Dach über der Mondbasis
  { points: [[24, -4], [24, 78]], r: 0.5, bounce: 0.4 },
  { points: [[24, 78], [17.8, 72.4], [14, 65.4], [14.9, 64.8], [18.4, 70], [23.5, 70.6]], r: 0.45, bounce: 0.4 },
  { points: [[RIGHT, 83.4], [24, 79]], r: 0.3, bounce: 0.3, oneWay: true },
  // Insel links: außen die Mondumlaufbahn, innen die Rampe
  { points: [[-18.6, 60], [-12.9, 54.6], [-12.4, 70], [-6.6, 70], [-6.1, 54.6], [-5.3, 55.4], [-5.6, 73], [-13.6, 86], [-18.6, 80]], r: 0.45, bounce: 0.45, closed: true },
  // Drei Tore oben
  { points: [[-4.4, 95.4], [-4.4, 99.4]], r: 0.4, bounce: 0.5 },
  { points: [[0.2, 95.4], [0.2, 99.4]], r: 0.4, bounce: 0.5 },
  { points: [[4.8, 95.4], [4.8, 99.4]], r: 0.4, bounce: 0.5 },
  { points: [[9.4, 95.4], [9.4, 99.4]], r: 0.4, bounce: 0.5 }
];

export interface Bumper {
  x: number;
  y: number;
  r: number;
}
export const BUMPERS: readonly Bumper[] = [{ x: 2.2, y: 85, r: 3.4 }, { x: 13, y: 84, r: 3.4 }, { x: 5.6, y: 74.5, r: 3.4 }];

/** Schleudern: Dreiecke über den Flipperfingern. Die Seite von der ersten zur zweiten Ecke schlägt aus. */
const sling: readonly [Pt, Pt, Pt] = [[-15.2, 33], [-9, 20.6], [-15.2, 24.6]];
export const SLINGS: readonly (readonly [Pt, Pt, Pt])[] = [sling, [[15.2, 33], [9, 20.6], [15.2, 24.6]]];
export const SLING_R = 0.6;

export const FLIPPER = { x: 9.7, y: 14.4, length: 8.3, base: 1.25, tip: 0.7, rest: -0.5, up: 0.52, upSpeed: 21, downSpeed: 13 } as const;

/** Buchstaben K O M E T, zu treffen von der Mitte aus. `side` zeigt, zu welcher Wand sie gehören. */
export const TARGETS: readonly { x: number; y: number; half: number; side: -1 | 1 }[] = [
  { x: -21.2, y: 50.6, half: 2.1, side: -1 }, { x: -21.2, y: 45.5, half: 2.1, side: -1 }, { x: -21.2, y: 40.4, half: 2.1, side: -1 },
  { x: 21.2, y: 48, half: 2.1, side: 1 }, { x: 21.2, y: 42.6, half: 2.1, side: 1 }
];

export const GATES: readonly Pt[] = [[-2.1, 97.4], [2.5, 97.4], [7.1, 97.4]];
/** Mondbasis: das Loch rechts unter dem Dach. */
export const HOLE = { x: 19.4, y: 66.4, r: 2 } as const;
export const SPINNER: Pt = [-21, 65];
/** Außen- und Innenbahnen von links nach rechts. */
export const LANES: readonly Pt[] = [[-21.4, 26], [-17.3, 29], [17.3, 29], [21.4, 26]];

/** Kometenschweif: die Rampe als Weg mit Höhe. */
export interface RampPoint {
  x: number;
  y: number;
  h: number;
}
const knots: readonly RampPoint[] = [
  { x: -9.5, y: 55.6, h: 0 }, { x: -9.5, y: 63, h: 2.2 }, { x: -9.5, y: 71, h: 5.4 }, { x: -9.8, y: 80, h: 7 }, { x: -11.6, y: 89, h: 7.6 }, { x: -16, y: 93.6, h: 7.8 }, { x: -20.2, y: 90, h: 7.6 },
  { x: -21.2, y: 81, h: 7.2 }, { x: -21.2, y: 66, h: 6.5 }, { x: -20.4, y: 52, h: 5.6 }, { x: -18.2, y: 41, h: 4.4 }, { x: -17.3, y: 34.6, h: 2.6 }, { x: -17.3, y: 30.4, h: 0.4 }
];
/** Glatter Weg durch die Stützpunkte (Catmull-Rom). */
const smooth = (at: number): RampPoint => {
  const i = Math.min(Math.floor(at), knots.length - 2);
  const t = at - i;
  const [a, b, c, d] = [knots[Math.max(i - 1, 0)], knots[i], knots[i + 1], knots[Math.min(i + 2, knots.length - 1)]];
  const mix = (key: keyof RampPoint): number => 0.5 * (2 * b[key] + (c[key] - a[key]) * t + (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t + (3 * b[key] - a[key] - 3 * c[key] + d[key]) * t * t * t);
  return { x: mix('x'), y: mix('y'), h: Math.max(mix('h'), 0) };
};
const RAMP_STEPS = 72;
export const RAMP: readonly RampPoint[] = Array.from({ length: RAMP_STEPS + 1 }, (_, i) => smooth((i / RAMP_STEPS) * (knots.length - 1)));
/** Zurückgelegter Weg bis zu jedem Punkt der Rampe. */
export const RAMP_WAY: readonly number[] = RAMP.reduce<number[]>((way, p, i) => [...way, i === 0 ? 0 : way[i - 1] + Math.hypot(p.x - RAMP[i - 1].x, p.y - RAMP[i - 1].y, p.h - RAMP[i - 1].h)], []);
export const RAMP_MOUTH = { y: 55.6, minX: -12, maxX: -7 } as const;

/** Lichter unter dem Glas. Der Name sagt dem Spiel, was es anmacht. */
export const LAMPS = {
  k: [-17.6, 50.6], o: [-17.6, 45.5], m: [-17.6, 40.4], e: [17.6, 48], t: [17.6, 42.6],
  tor0: [-2.1, 92], tor1: [2.5, 92], tor2: [7.1, 92],
  orbit: [-17.2, 55.4], rampe: [-9.4, 49.4], basis: [15.8, 60.2],
  kapitel1: [-7.2, 34], kapitel2: [-4.2, 38.4], kapitel3: [0, 40], kapitel4: [4.2, 38.4], kapitel5: [7.2, 34],
  retter: [0, 9.6], extra: [0, 33.6], jackpot: [-9.4, 45.4]
} as const satisfies Record<string, Pt>;
export type LampId = keyof typeof LAMPS;
