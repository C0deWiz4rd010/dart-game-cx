import type { ViewSpace } from './camera';
import type { FloorPlan } from './floor';
import { BENCH_Y, type Place } from './guests';
import type { BarPlace } from './places';

/** Weit genug, dass aus dem Saal immer die Bühnenkante der nächste Ausweg ist. */
const FAR = 40;

/** Bühne, Laufsteg und Umkleide des Kronenpalasts, Lage wie in `palast.py` und `palast_teile.py`. `tests/barRoom.test.mjs` vergleicht sie mit der gebauten Datei. */
export const PALACE: FloorPlan = {
  area: { minX: -11.2, maxX: 6.95, minZ: 0.06, maxZ: 10.4 },
  pillars: [
    // Säule mit dem Pokal
    { x: 2.35, z: 3, r: 0.25 },
    // Fernsehkamera
    { x: 4.4, z: 3.1, r: 0.42 },
    // Hocker vor dem Schminktisch
    { x: -8.55, z: 0.95, r: 0.2 },
    // Tischchen mit dem Dartkoffer
    { x: -10.75, z: 3.3, r: 0.31 }
  ],
  blocks: [
    // Bänke und Fans links und rechts vom Laufsteg, die linke Fläche reicht bis hinter die Umkleide
    { minX: -FAR, maxX: -0.8, minZ: 3.84, maxZ: FAR },
    { minX: 0.8, maxX: FAR, minZ: 3.84, maxZ: FAR },
    // Trennwand zur Umkleide mit dem Durchgang
    { minX: -7.14, maxX: -6.96, minZ: -0.1, maxZ: 1.29 },
    { minX: -7.14, maxX: -6.96, minZ: 2.31, maxZ: 4 },
    // Pfeilersockel neben der Scheibe
    { minX: -1.54, maxX: -1.18, minZ: -0.1, maxZ: 0.17 },
    { minX: 1.18, maxX: 1.54, minZ: -0.1, maxZ: 0.17 },
    // Spielerbank und Lautsprecher
    { minX: 3.58, maxX: 5.62, minZ: -0.1, maxZ: 0.52 },
    { minX: 6.03, maxX: 6.67, minZ: 3.04, maxZ: 3.56 },
    // Schminktisch, Spinde, Sofa und Kleiderstange
    { minX: -9.31, maxX: -7.79, minZ: -0.1, maxZ: 0.53 },
    { minX: -11.2, maxX: -10.65, minZ: 0.72, maxZ: 2.36 },
    { minX: -10.42, maxX: -8.28, minZ: 3.2, maxZ: 3.87 },
    { minX: -8.29, maxX: -7.22, minZ: 3.06, maxZ: 3.64 }
  ]
};

export const PALACE_VIEW: ViewSpace = {
  box: { minX: -10.98, maxX: 6.7, minY: 0.4, maxY: 2.9, minZ: 0.24, maxZ: 11.3 },
  solids: [
    // Trennwand samt Sturz, Decke der Umkleide und alles hinter ihrer Rückwand
    { minX: -7.3, maxX: -6.8, minY: 0, maxY: 3, minZ: 0, maxZ: 1.42 },
    { minX: -7.3, maxX: -6.8, minY: 0, maxY: 3, minZ: 2.18, maxZ: 4.4 },
    { minX: -7.3, maxX: -6.8, minY: 2.02, maxY: 3, minZ: 0, maxZ: 4.4 },
    { minX: -11.4, maxX: -6.8, minY: 2.5, maxY: 3, minZ: 0, maxZ: 4 },
    { minX: -11.4, maxX: -6.8, minY: 0, maxY: 3, minZ: 3.62, maxZ: 12 },
    // Lampe, Schminktisch, Spinde, Tischchen, Sofa und Kleiderstange
    { minX: -9.5, maxX: -8.8, minY: 2.05, maxY: 3, minZ: 1.55, maxZ: 2.25 },
    { minX: -9.4, maxX: -7.7, minY: 0, maxY: 1.05, minZ: 0, maxZ: 0.62 },
    { minX: -11.2, maxX: -10.5, minY: 0, maxY: 2.15, minZ: 0.6, maxZ: 2.52 },
    { minX: -11.2, maxX: -10.35, minY: 0, maxY: 1.25, minZ: 2.9, maxZ: 3.7 },
    { minX: -10.55, maxX: -8.15, minY: 0, maxY: 1.05, minZ: 3.05, maxZ: 3.9 },
    { minX: -8.4, maxX: -7.1, minY: 0, maxY: 1.75, minZ: 2.95, maxZ: 3.75 },
    // Pokal, Bank, Kamera und Lautsprecher
    { minX: 2, maxX: 2.7, minY: 0, maxY: 1.78, minZ: 2.65, maxZ: 3.35 },
    { minX: 3.48, maxX: 5.72, minY: 0, maxY: 1.2, minZ: 0, maxZ: 0.62 },
    { minX: 3.95, maxX: 4.85, minY: 0, maxY: 1.72, minZ: 2.65, maxZ: 3.55 },
    { minX: 5.9, maxX: 6.8, minY: 0, maxY: 1.8, minZ: 2.9, maxZ: 3.7 },
    // Köpfe und Arme der Fans, hinten die Stufen und das Portal
    { minX: -7, maxX: -1.2, minY: 0, maxY: 1.45, minZ: 4.6, maxZ: 12 },
    { minX: 1.2, maxX: 7, minY: 0, maxY: 1.45, minZ: 4.6, maxZ: 12 },
    { minX: -7, maxX: -1.2, minY: 0, maxY: 3, minZ: 9.9, maxZ: 12 },
    { minX: 1.2, maxX: 7, minY: 0, maxY: 3, minZ: 9.9, maxZ: 12 },
    // Bühnenrahmen
    { minX: 6.3, maxX: 7, minY: 0, maxY: 3, minZ: 3.6, maxZ: 12 }
  ]
};

/** Vorn wartet, wer als Nächstes dran ist, danach die Bank und die Umkleide. */
export const PALACE_SEATS: readonly Place[] = [
  { x: 2.6, z: 1.5, heading: -1.45, pose: 'hold', meet: { x: 1.7, z: 1.62 } },
  { x: -4.6, z: 2.9, heading: 2.2, pose: 'hold', meet: { x: -3.9, z: 2.3 } },
  { x: 4.2, z: 0.3, heading: -0.12, pose: 'sit', seat: BENCH_Y, meet: { x: 3.95, z: 1.4 } },
  { x: -7.75, z: 2.62, heading: -2.1, pose: 'hold', meet: { x: -8.55, z: 2.1 } }
];

/** Lage wie in `palast.py` und `palast_teile.py`. */
export const PALACE_PLACES: readonly BarPlace[] = [
  { id: 'scheibe', at: { x: 0, y: 1.73, z: 0 }, r: 0.32, sign: 2.16, stand: { x: 0, z: 2.57 } },
  { id: 'turnierplan', at: { x: -3.4, y: 1.72, z: 0 }, r: 0.8, sign: 2.84, stand: { x: -2.9, z: 2.1 }, low: true },
  { id: 'pokal', at: { x: 2.35, y: 1.3, z: 3 }, r: 0.32, sign: 1.86, stand: { x: 1.6, z: 2.5 }, low: true },
  { id: 'publikum', at: { x: -2.4, y: 0.9, z: 5.4 }, r: 0.8, sign: 1.55, stand: { x: -2.4, z: 3.3 } },
  { id: 'laufsteg', at: { x: 0, y: 1.6, z: 13.2 }, r: 0.9, sign: 2.5, stand: { x: 0, z: 9.6 } },
  { id: 'spiegel', at: { x: -8.55, y: 1.42, z: 0.05 }, r: 0.5, sign: 2.12, stand: { x: -7.9, z: 1.35 }, low: true },
  { id: 'koffer', at: { x: -10.75, y: 0.95, z: 3.3 }, r: 0.3, sign: 1.3, stand: { x: -9.95, z: 2.75 }, low: true },
  { id: 'ausgang', at: { x: -10.45, y: 1.2, z: 0 }, r: 0.5, sign: 2.6, stand: { x: -10.1, z: 1.2 } }
];
