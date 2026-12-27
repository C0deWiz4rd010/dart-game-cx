import { createRng } from '../../rules/rng';
import type { Rgb } from '../stageLight';

/** Orte mit großem Publikum. Jeder hat seinen eigenen Bildbogen, siehe tools/crowd/fans.mjs. */
export type FanSite = 'halle' | 'palast' | 'zelt';

export interface FanSeat {
  x: number;
  y: number;
  z: number;
  /** Wer dort steht: Zeile im Bildbogen. */
  fan: number;
  flip: boolean;
  size: number;
  /** Farbe von Trikot, Schal oder Hut. */
  dye: Rgb;
  light: Rgb;
  /** Zufallszahl der Person, 0..1. Danach richtet sich, wie schnell und wie laut sie mitgeht. */
  who: number;
  row: number;
}

interface Row {
  z: number;
  y: number;
  /** Abschnitte, in denen Leute stehen, von links nach rechts. */
  spans: readonly (readonly [from: number, to: number])[];
  /** Abstand von Schulter zu Schulter. */
  gap: number;
}

const mirrored = (from: number, to: number): Row['spans'] => [[-to, -from], [from, to]];
/** Zwei Reihen je Stufe, die hintere schaut durch die Lücken der vorderen. */
const pair = (z: number, y: number, spans: Row['spans'], gap: number, deep = 0.36): Row[] => [{ z, y, spans, gap }, { z: z + deep, y: y + 0.04, spans, gap }];

/** Dieselben Stufen, Tische und Bänke wie in tools/blender/halle.py, palast.py und zelt.py. */
const ROWS: Record<FanSite, readonly Row[]> = {
  halle: ([[5.0, -0.55], [5.9, -0.2], [6.8, 0.2], [7.7, 0.62], [8.6, 1.05]] as const).flatMap(([z, y]) => pair(z - 0.12, y, [[-6.5, 6.5]], 0.6)),
  palast: [
    ...[5.75, 7.55, 9.35].flatMap((z): Row[] => [
      { z: z - 0.52, y: -1.1, spans: mirrored(2.0, 7.2), gap: 0.66 },
      ...pair(z + 0.55, -1.1, mirrored(2.05, 7.5), 0.62, 0.42)
    ]),
    ...pair(11.0, -0.6, mirrored(2.1, 7.6), 0.58),
    ...pair(12.2, 0, mirrored(2.1, 7.6), 0.58),
    { z: 13.4, y: 0.5, spans: mirrored(2.4, 7.7), gap: 0.55 }
  ],
  zelt: [
    ...pair(4.88, 0, mirrored(1.15, 4.3), 0.66, 0.42),
    { z: 5.52, y: 0.1, spans: mirrored(1.15, 4.4), gap: 0.62 },
    ...pair(6.6, 0.1, mirrored(1.15, 4.5), 0.62, 0.42),
    { z: 7.24, y: 0.2, spans: mirrored(1.15, 4.5), gap: 0.62 },
    ...pair(8.3, 0.2, mirrored(1.2, 4.6), 0.6, 0.42),
    // Vor der Kapelle wird getanzt.
    ...pair(9.1, 0, mirrored(0.95, 4.5), 0.58, 0.4)
  ]
};

/** Vereinsfarben. Fans stehen in Blöcken zusammen, deshalb wechseln sie nicht von Kopf zu Kopf. */
const CLUBS: Record<FanSite, readonly (readonly string[])[]> = {
  halle: [['#c8322b', '#e8b13a', '#d9582c', '#8f2320'], ['#1f6fc4', '#3a8fd8', '#2fa3c9', '#24407e'], ['#e07a24', '#2c2f3a', '#f2c94a', '#b8442a'], ['#7b45b8', '#e8579a', '#a05fd0', '#4b3a94']],
  palast: [['#c8322b', '#d9582c', '#e8b13a', '#7a1f3a'], ['#1f6fc4', '#2fa3c9', '#3a8fd8', '#24407e'], ['#e8579a', '#7b45b8', '#f2c94a', '#e07a24'], ['#e07a24', '#c8322b', '#d6a63a', '#2f7f79']],
  zelt: [['#c03a32', '#a8442e', '#8f2320', '#b56a2a'], ['#3569a8', '#4f86c0', '#24407e', '#5b7fae'], ['#c9556f', '#8a3a5c', '#b0486a', '#d08a2e'], ['#4c7a4a', '#d6a63a', '#6a8f3f', '#2f5a50']]
};

/** Wie hell und in welcher Farbe das Licht auf vordere und hintere Reihen fällt. */
const LIGHT: Record<FanSite, { front: Rgb; back: Rgb; edge: Rgb }> = {
  halle: { front: [0.86, 0.78, 0.86], back: [0.5, 0.46, 0.78], edge: [0.55, 0.42, 0.95] },
  palast: { front: [1, 0.86, 0.7], back: [0.74, 0.56, 0.46], edge: [0.86, 0.56, 0.72] },
  zelt: { front: [1, 0.92, 0.8], back: [0.86, 0.72, 0.56], edge: [0.95, 0.72, 0.52] }
};

const linear = (hex: string): Rgb => [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2) as Rgb;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => a.map((v, i) => v + (b[i] - v) * k) as Rgb;

/** Alle Plätze eines Orts. Immer dieselben Leute am selben Platz. `signs`: Zeilen mit Schrift, die nie gespiegelt werden. */
export const seatsOf = (site: FanSite, fans: number, signs: readonly number[]): FanSeat[] => {
  const rng = createRng(site.length * 977 + fans);
  const next = (): number => rng.next();
  const seats: FanSeat[] = [];
  const rows = ROWS[site];
  const [first, last] = [rows[0].z, rows[rows.length - 1].z];
  const { front, back, edge } = LIGHT[site];
  rows.forEach(({ z, y, spans, gap }, row) => {
    for (const [from, to] of spans) {
      let x = from + gap * (row % 2 ? 0.5 : 0) + next() * 0.12;
      while (x <= to) {
        const at = { x: x + (next() - 0.5) * 0.1, z: z + (next() - 0.5) * 0.14 };
        // Es kommt dran, wessen Doppelgänger am weitesten weg steht. Schilder sind selten und nie ganz vorn.
        const far = Array.from({ length: fans }, () => 4);
        for (const other of seats) far[other.fan] = Math.min(far[other.fan], Math.hypot(other.x - at.x, other.z - at.z));
        const score = far.map((metres, i) => metres + next() * 0.9 - (signs.includes(i) ? (row % 3 === 0 ? 9 : next() * 3) : 0));
        const fan = score.indexOf(Math.max(...score));
        const clubs = CLUBS[site];
        const club = clubs[Math.floor(Math.abs(at.x * 0.33 + at.z * 0.21 + 40 + next() * 0.7)) % clubs.length];
        const depth = (at.z - first) / Math.max(last - first, 1);
        const light = mix(mix(front, back, depth), edge, Math.min(1, Math.abs(at.x) / 7) ** 2 * 0.6);
        const shade = 0.86 + next() * 0.22;
        seats.push({ ...at, y, fan, flip: !signs.includes(fan) && next() < 0.5, size: 0.97 + next() * 0.12, dye: linear(club[Math.floor(next() * club.length)]), light: light.map((v) => v * shade) as Rgb, who: next(), row });
        x += gap * (0.86 + next() * 0.3);
      }
    }
  });
  return seats;
};
