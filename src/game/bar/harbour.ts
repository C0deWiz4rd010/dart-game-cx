import type { ViewSpace } from './camera';
import type { FloorPlan, Pillar } from './floor';
import { STOOL_Y, type Host, type Place } from './guests';
import type { BarPlace } from './places';

const STOOL_R = 0.19;
const TABLE_R = 0.34;
const LAMPS = [[-1.55, 1.5], [1.55, 1.5], [-2.7, 2.75], [2, 3]] as const;
const stool = (x: number, z: number): Pillar => ({ x, z, r: STOOL_R });

/** Die Hafenkneipe, Lage wie in `hafen.py`. `tests/barRoom.test.mjs` vergleicht sie mit der gebauten Datei. Hinter den Tresen kommt niemand. */
export const HARBOUR: FloorPlan = {
  area: { minX: -4.06, maxX: 4.06, minZ: 0.02, maxZ: 3.9 },
  pillars: [
    { x: -2.7, z: 2.75, r: TABLE_R },
    { x: 2, z: 3, r: TABLE_R },
    stool(-3.25, 2.55),
    stool(-2.3, 3.2),
    stool(1.5, 3.35),
    stool(-1.4, 3.72),
    stool(1.4, 3.72),
    // Fernrohr: drei Beine und das Okular
    { x: 3.3, z: 3.05, r: 0.34 },
    { x: 2.98, z: 3.05, r: 0.15 },
    { x: 3.72, z: 3.05, r: 0.1 },
    // Fässer unter Nebelhorn und Anker
    { x: 1.72, z: 0.26, r: 0.23 },
    { x: 2.55, z: 0.32, r: 0.29 },
    { x: 3.25, z: 0.4, r: 0.33 }
  ],
  blocks: [
    // Rettungsring, Steuerrad und Nebelhorn stehen etwas von der Wand ab
    { minX: -2.94, maxX: -1.94, minZ: -0.1, maxZ: 0.12 },
    { minX: 1.52, maxX: 2.24, minZ: -0.1, maxZ: 0.19 },
    // Seemannskiste
    { minX: -3.84, maxX: -2.86, minZ: -0.1, maxZ: 0.58 },
    // Fensterbank zum Hafen
    { minX: 3.92, maxX: 4.4, minZ: 1.64, maxZ: 4.5 }
  ]
};

export const HARBOUR_VIEW: ViewSpace = {
  box: { minX: -3.96, maxX: 3.96, minY: 0.4, maxY: 2.46, minZ: 0.26, maxZ: 3.82 },
  solids: [
    { minX: -3.95, maxX: -2.75, minY: 0, maxY: 0.8, minZ: 0, maxZ: 0.7 },
    { minX: 1.4, maxX: 3.7, minY: 0, maxY: 1.1, minZ: 0, maxZ: 0.85 },
    { minX: 1.6, maxX: 2.2, minY: 1.2, maxY: 1.85, minZ: 0, maxZ: 0.6 },
    { minX: -3.14, maxX: -2.26, minY: 0.9, maxY: 1.4, minZ: 2.31, maxZ: 3.19 },
    { minX: 1.56, maxX: 2.44, minY: 0.9, maxY: 1.4, minZ: 2.56, maxZ: 3.44 },
    { minX: 2.75, maxX: 3.95, minY: 0, maxY: 1.55, minZ: 2.7, maxZ: 3.4 },
    { minX: 3.8, maxX: 4.4, minY: 0.7, maxY: 1.6, minZ: 1.6, maxZ: 4.5 },
    // Laternen
    ...LAMPS.map(([x, z]) => ({ minX: x - 0.2, maxX: x + 0.2, minY: 2, maxY: 3, minZ: z - 0.2, maxZ: z + 0.2 }))
  ]
};

export const HARBOUR_PLACES: readonly BarPlace[] = [
  { id: 'scheibe', at: { x: 0, y: 1.73, z: 0 }, r: 0.32, sign: 2.16, stand: { x: 0, z: 2.57 } },
  { id: 'steuerrad', at: { x: -2.35, y: 1.55, z: 0.1 }, r: 0.45, sign: 2.18, stand: { x: -2.2, z: 1.25 }, low: true },
  { id: 'nebelhorn', at: { x: 1.9, y: 1.5, z: 0.15 }, r: 0.3, sign: 1.98, stand: { x: 1.75, z: 1.25 }, low: true },
  { id: 'fernrohr', at: { x: 3.3, y: 1.3, z: 3.05 }, r: 0.36, sign: 1.72, stand: { x: 2.72, z: 2.5 }, low: true },
  { id: 'klabauter', at: { x: 1.95, y: 1.3, z: 4.42 }, r: 0.24, sign: 1.72, stand: { x: 1, z: 3.34 } },
  { id: 'ausgang', at: { x: 4.2, y: 1.3, z: 0.95 }, r: 0.5, sign: 2.2, stand: { x: 3.42, z: 1.2 } }
];

/** Enno steht hinter seinem aufgeschnittenen Beiboot. */
export const ENNO: Host = { who: 'enno', x: 0, z: 4.96, heading: Math.PI, pose: 'bar', meet: { x: 0, z: 3.54 }, up: 0.18, along: 0.4 };

/** Vorn steht, wer als Erster mit zur Scheibe kommt. */
export const HARBOUR_SEATS: readonly Place[] = [
  { x: 1.6, z: 2.66, heading: -2.35, pose: 'hold', meet: { x: 1, z: 1.98 } },
  { x: -1.4, z: 3.72, heading: Math.PI - 0.3, pose: 'sit', seat: STOOL_Y, meet: { x: -0.95, z: 2.85 } },
  { x: -2.3, z: 3.2, heading: 2.8, pose: 'sit', seat: STOOL_Y, meet: { x: -1.75, z: 2.4 } },
  { x: -3.76, z: 2, heading: Math.PI / 2, pose: 'lean', meet: { x: -2.95, z: 1.75 } }
];
