import type { ViewSpace } from './camera';
import type { FloorPlan } from './floor';
import { STOOL_Y, type Host, type Place } from './guests';
import type { BarPlace } from './places';

const STOOL_R = 0.19;
const TABLE_R = 0.32;

/** Die Spielhalle, Lage wie in `spielhalle.py`. `tests/barRoom.test.mjs` vergleicht sie mit der gebauten Datei. */
export const ARCADE: FloorPlan = {
  area: { minX: -4.8, maxX: 4.8, minZ: 0.02, maxZ: 4.16 },
  pillars: [
    { x: -1.62, z: 2.95, r: TABLE_R },
    { x: 1.55, z: 3, r: TABLE_R },
    { x: -2.12, z: 2.72, r: STOOL_R },
    { x: -1.42, z: 3.45, r: STOOL_R },
    { x: 2.03, z: 3.28, r: STOOL_R }
  ],
  blocks: [
    // Drei Automaten nebeneinander, der mittlere kommt erst im Spiel dazu
    { minX: -1.88, maxX: 1.97, minZ: -0.1, maxZ: 0.21 },
    // Unter der Plane, der Stoff steht vorn etwas ab
    { minX: 1.02, maxX: 1.97, minZ: -0.1, maxZ: 0.33 },
    // Regal der Trainingsecke
    { minX: -4.62, maxX: -3.08, minZ: -0.1, maxZ: 0.3 },
    // Rennsitz
    { minX: 2.33, maxX: 3.17, minZ: -0.1, maxZ: 1.74 },
    // Lufthockey
    { minX: 2.28, maxX: 4.22, minZ: 2.63, maxZ: 3.67 },
    // Greifautomat
    { minX: -5, maxX: -4.04, minZ: 2.08, maxZ: 3.02 },
    // Gewinntheke
    { minX: -5, maxX: -2.22, minZ: 3.68, maxZ: 4.4 },
    // Zwei Flipper vor den Spielautomaten
    { minX: -0.64, maxX: 0.64, minZ: 3.55, maxZ: 4.4 }
  ]
};

export const ARCADE_VIEW: ViewSpace = {
  box: { minX: -4.66, maxX: 4.66, minY: 0.4, maxY: 2.72, minZ: 0.26, maxZ: 4.06 },
  solids: [
    { minX: -2, maxX: 2, minY: 0, maxY: 2.4, minZ: 0, maxZ: 0.36 },
    { minX: -4.75, maxX: -2.95, minY: 0.5, maxY: 1.5, minZ: 0, maxZ: 0.42 },
    { minX: 2.2, maxX: 3.3, minY: 0, maxY: 1.95, minZ: 0, maxZ: 1.86 },
    { minX: 2.16, maxX: 4.34, minY: 0, maxY: 1, minZ: 2.5, maxZ: 3.8 },
    { minX: -5, maxX: -3.92, minY: 0, maxY: 2.2, minZ: 1.96, maxZ: 3.14 },
    { minX: -5, maxX: -2.1, minY: 0, maxY: 1.52, minZ: 3.56, maxZ: 4.4 },
    { minX: -0.76, maxX: 0.76, minY: 0, maxY: 1.86, minZ: 3.44, maxZ: 4.4 },
    { minX: -2.04, maxX: -1.2, minY: 0.9, maxY: 1.4, minZ: 2.53, maxZ: 3.37 },
    { minX: 1.13, maxX: 1.97, minY: 0.9, maxY: 1.4, minZ: 2.58, maxZ: 3.42 }
  ]
};

export const ARCADE_PLACES: readonly BarPlace[] = [
  { id: 'strikeomat', at: { x: 0, y: 1.73, z: 0.1 }, r: 0.42, sign: 2.52, stand: { x: 0, z: 2.57 } },
  { id: 'gewinne', at: { x: -2.75, y: 0.85, z: 3.9 }, r: 0.42, sign: 1.42, stand: { x: -2.72, z: 3.3 }, low: true },
  { id: 'training', at: { x: -3.85, y: 1.35, z: 0.1 }, r: 0.55, sign: 2.42, stand: { x: -3.75, z: 1.25 }, low: true },
  { id: 'bestenliste', at: { x: -2.5, y: 1.62, z: 0 }, r: 0.52, sign: 2.36, stand: { x: -2.4, z: 1.6 }, low: true },
  { id: 'plane', at: { x: 1.5, y: 1.4, z: 0.2 }, r: 0.4, sign: 2.62, stand: { x: 0.98, z: 1.42 }, low: true },
  { id: 'weltraum', at: { x: -1.72, y: 1.28, z: 4.28 }, r: 0.34, sign: 2.3, stand: { x: -1.85, z: 3.7 }, low: true },
  { id: 'keksklau', at: { x: -0.98, y: 1.2, z: 4.26 }, r: 0.34, sign: 2.16, stand: { x: -0.94, z: 3.72 }, low: true },
  { id: 'hockey', at: { x: 3.25, y: 0.86, z: 3.15 }, r: 0.55, sign: 1.95, stand: { x: 3.25, z: 2.26 }, low: true },
  { id: 'rennen', at: { x: 2.75, y: 1.2, z: 0.5 }, r: 0.5, sign: 2.3, stand: { x: 2.75, z: 2.2 }, low: true },
  { id: 'ping', at: { x: -1.62, y: 1.08, z: 2.95 }, r: 0.34, sign: 1.85, stand: { x: -1.3, z: 2.2 }, low: true },
  { id: 'greifer', at: { x: -4.5, y: 1.25, z: 2.55 }, r: 0.42, sign: 2.3, stand: { x: -3.62, z: 2.55 } },
  { id: 'flipper', at: { x: 0, y: 1.1, z: 4 }, r: 0.5, sign: 2.24, stand: { x: 0.36, z: 3.24 }, low: true },
  { id: 'faust', at: { x: 0.98, y: 1.3, z: 4.5 }, r: 0.34, sign: 2.2, stand: { x: 0.92, z: 3.68 }, low: true },
  { id: 'block', at: { x: 1.72, y: 1.24, z: 4.45 }, r: 0.34, sign: 2.34, stand: { x: 1.86, z: 3.7 }, low: true },
  { id: 'getraenke', at: { x: 2.62, y: 1.25, z: 4.5 }, r: 0.36, sign: 2.24, stand: { x: 1.98, z: 3.9 }, low: true },
  { id: 'wechsler', at: { x: 3.4, y: 1.2, z: 4.6 }, r: 0.32, sign: 1.9, stand: { x: 4.47, z: 3.88 }, low: true },
  { id: 'ausgang', at: { x: 4.95, y: 1.3, z: 0.95 }, r: 0.5, sign: 2.2, stand: { x: 4.12, z: 0.98 } }
];

/** Lotte steht hinter ihrer Gewinntheke. */
export const LOTTE: Host = { who: 'lotte', x: -3.7, z: 4.46, heading: Math.PI, pose: 'bar', meet: { x: -3.62, z: 3.32 }, up: 0.12, along: 0.4 };

/** Vorn steht, wer als Erster mit zum Automaten kommt. */
export const ARCADE_SEATS: readonly Place[] = [
  { x: 1.52, z: 1.2, heading: -0.75, pose: 'hold', meet: { x: 1.02, z: 2 } },
  // Spielt am linken Flipper, der rechte ist frei
  { x: -0.42, z: 3.27, heading: 0.12, pose: 'zock', meet: { x: -0.7, z: 2.5 } },
  { x: 2.03, z: 3.28, heading: -2.1, pose: 'sit', seat: STOOL_Y, meet: { x: 1.72, z: 2.41 } },
  { x: 4.72, z: 1.64, heading: -Math.PI / 2, pose: 'lean', meet: { x: 3.82, z: 1.86 } }
];
