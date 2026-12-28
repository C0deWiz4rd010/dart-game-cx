// Alle Dart-Sets als reine Daten. Formen in Metern ab der Spitze wie in `three/dartShape.ts`, gezeichnet wird anderswo.
import { BARREL_PROFILES, BARREL_RADIUS, FLIGHT_OUTLINES, type Profile } from '../three/dartShape';
import type { DartStats } from '../throw/dartStats';

/** Radien als Vielfaches des üblichen Barrels. */
const barrel = (points: ReadonlyArray<readonly [number, number]>): Profile => points.map(([d, k]) => [d, k * BARREL_RADIUS] as const);

/** Jeder Umriss beginnt am Kragen der Spitze. Die Länge ist verschieden, der Schaft setzt am letzten Punkt an. */
export const BARREL_OUTLINES = {
  straight: BARREL_PROFILES.straight,
  tapered: BARREL_PROFILES.tapered,
  torpedo: BARREL_PROFILES.torpedo,
  bomb: barrel([[0.031, 0.32], [0.0325, 0.72], [0.036, 1.08], [0.042, 1.26], [0.05, 1.28], [0.058, 1.18], [0.065, 0.96], [0.0705, 0.74], [0.073, 0.55]]),
  pencil: barrel([[0.031, 0.3], [0.0325, 0.6], [0.0345, 0.76], [0.06, 0.76], [0.081, 0.76], [0.0825, 0.7], [0.084, 0.52]]),
  waisted: barrel([[0.031, 0.3], [0.0335, 0.78], [0.0365, 1.02], [0.045, 1], [0.0535, 0.82], [0.0605, 0.8], [0.068, 0.96], [0.0755, 1.02], [0.0795, 0.9], [0.0825, 0.55]]),
  fin: barrel([[0.031, 0.3], [0.034, 0.58], [0.04, 0.84], [0.0485, 1.06], [0.0525, 1.1], [0.0535, 0.92], [0.066, 0.88], [0.0765, 0.8], [0.0805, 0.7], [0.0825, 0.54]]),
  scalloped: barrel([
    [0.031, 0.3], [0.0335, 0.74], [0.0365, 1.02], [0.0395, 1.04], [0.0435, 0.84], [0.0475, 1.04], [0.0515, 0.84], [0.0555, 1.04],
    [0.0595, 0.84], [0.0635, 1.04], [0.0675, 0.86], [0.0715, 1.02], [0.0765, 0.94], [0.0805, 0.78], [0.0825, 0.55]
  ]),
  reversed: barrel([[0.031, 0.32], [0.0325, 0.8], [0.0355, 1.1], [0.0415, 1.12], [0.0535, 0.98], [0.0675, 0.84], [0.0785, 0.76], [0.0815, 0.7], [0.0835, 0.53]]),
  ringed: barrel([
    [0.031, 0.3], [0.0335, 0.72], [0.0355, 0.94], [0.0445, 0.94], [0.045, 1.1], [0.0475, 1.1], [0.048, 0.94], [0.0585, 0.94],
    [0.059, 1.1], [0.0615, 1.1], [0.062, 0.94], [0.0725, 0.94], [0.073, 1.1], [0.0755, 1.1], [0.076, 0.94], [0.0805, 0.84], [0.0825, 0.55]
  ]),
  royal: barrel([[0.031, 0.32], [0.0325, 0.82], [0.0345, 1.1], [0.0375, 1.1], [0.039, 0.92], [0.049, 0.96], [0.0595, 1.02], [0.0705, 0.96], [0.0755, 0.92], [0.077, 1.1], [0.0795, 1.08], [0.082, 0.55]]),
  teardrop: barrel([[0.031, 0.32], [0.0325, 0.78], [0.0365, 1.12], [0.0425, 1.18], [0.0505, 1.06], [0.0595, 0.84], [0.0685, 0.7], [0.0755, 0.64], [0.0785, 0.53]]),
  hourglass: barrel([[0.031, 0.3], [0.0335, 0.8], [0.037, 0.96], [0.0455, 0.86], [0.0555, 0.72], [0.0655, 0.8], [0.0745, 0.94], [0.0785, 0.88], [0.0815, 0.54]]),
  stepped: barrel([[0.031, 0.32], [0.0325, 0.86], [0.034, 1.14], [0.0455, 1.14], [0.046, 1.02], [0.0575, 1.02], [0.058, 0.9], [0.0695, 0.9], [0.07, 0.78], [0.0785, 0.78], [0.081, 0.54]]),
  quill: barrel([[0.031, 0.3], [0.033, 0.56], [0.0365, 0.74], [0.0465, 0.84], [0.0565, 0.8], [0.0665, 0.72], [0.0755, 0.66], [0.078, 0.52]]),
  hammer: barrel([[0.031, 0.34], [0.032, 0.9], [0.0335, 1.24], [0.0485, 1.24], [0.0495, 1.06], [0.0605, 1.06], [0.0615, 1.22], [0.0685, 1.22], [0.0705, 1], [0.0745, 0.8], [0.077, 0.55]]),
  // Für den Automaten
  pixel: barrel([[0.031, 0.32], [0.032, 0.78], [0.0405, 0.78], [0.041, 1.02], [0.0505, 1.02], [0.051, 1.2], [0.0605, 1.2], [0.061, 1.02], [0.0705, 1.02], [0.071, 0.78], [0.0785, 0.78], [0.0805, 0.54]]),
  lantern: barrel([[0.031, 0.3], [0.0335, 0.66], [0.0375, 0.8], [0.0465, 0.78], [0.0535, 0.86], [0.0605, 1.08], [0.0675, 1.2], [0.0735, 1.08], [0.0775, 0.78], [0.0795, 0.53]]),
  trophy: barrel([[0.031, 0.32], [0.0325, 0.84], [0.0355, 1.16], [0.0445, 1.12], [0.0525, 0.86], [0.0575, 0.7], [0.0625, 0.74], [0.0655, 1.04], [0.0755, 1.08], [0.0785, 0.94], [0.081, 0.55]]),
  candy: barrel([[0.031, 0.3], [0.034, 0.82], [0.038, 1.12], [0.0425, 0.9], [0.047, 1.14], [0.0515, 0.92], [0.056, 1.12], [0.0605, 0.88], [0.065, 1.04], [0.0695, 0.8], [0.0735, 0.72], [0.076, 0.53]]),
  coins: barrel([
    [0.031, 0.32], [0.032, 1], [0.0365, 1], [0.037, 1.14], [0.0415, 1.14], [0.042, 1], [0.0465, 1], [0.047, 1.14], [0.0515, 1.14], [0.052, 1], [0.0565, 1], [0.057, 1.14], [0.0615, 1.14],
    [0.062, 1], [0.0665, 1], [0.067, 0.84], [0.0755, 0.8], [0.0785, 0.54]
  ]),
  keg: barrel([
    [0.031, 0.32], [0.0325, 0.84], [0.0355, 0.98], [0.036, 1.12], [0.039, 1.14], [0.0395, 1.03], [0.0475, 1.14], [0.048, 1.24], [0.051, 1.24], [0.0515, 1.14],
    [0.0595, 1.03], [0.06, 1.14], [0.063, 1.12], [0.0635, 0.98], [0.0695, 0.82], [0.0735, 0.55]
  ]),
  bauble: barrel([[0.031, 0.32], [0.033, 0.7], [0.037, 1.04], [0.0415, 1.14], [0.046, 1.02], [0.0485, 0.76], [0.0515, 0.96], [0.0565, 1.06], [0.0615, 0.94], [0.0635, 0.72], [0.0665, 0.86], [0.0715, 0.9], [0.0765, 0.72], [0.079, 0.53]]),
  sceptre: barrel([
    [0.031, 0.32], [0.0325, 0.9], [0.0345, 1.2], [0.0385, 1.2], [0.0395, 0.98], [0.0415, 0.86], [0.0545, 0.84], [0.0675, 0.84], [0.0695, 0.98], [0.0705, 1.14], [0.0735, 1.14], [0.0745, 0.92], [0.0775, 1.02], [0.0805, 0.9], [0.083, 0.54]
  ]),
  // Griff eines Zapfhahns
  tap: barrel([
    [0.031, 0.32], [0.0325, 0.9], [0.0345, 1.14], [0.0375, 1.14], [0.0385, 0.84], [0.0405, 0.78], [0.0475, 0.92], [0.0555, 1.12], [0.0625, 1.2], [0.0685, 1.08], [0.0715, 0.86], [0.0725, 1.04], [0.0755, 1.04], [0.0765, 0.8], [0.0795, 0.54]
  ]),
  beam: barrel([[0.031, 0.3], [0.0325, 0.68], [0.036, 0.88], [0.0535, 0.88], [0.054, 0.76], [0.0565, 0.76], [0.057, 0.88], [0.078, 0.8], [0.082, 0.7], [0.084, 0.52]])
} as const satisfies Record<string, Profile>;

/** Abstand als Anteil der Schaftlänge, Radius in Metern. */
export const SHAFT_SHAPES = {
  waisted: [[0, 0.0026], [0.08, 0.0029], [0.18, 0.0024], [0.85, 0.0022], [1, 0.0028]],
  straight: [[0, 0.0026], [0.06, 0.0027], [0.94, 0.0027], [1, 0.0028]],
  cone: [[0, 0.0026], [0.1, 0.0032], [0.6, 0.0022], [0.9, 0.0021], [1, 0.0028]],
  ribbed: [[0, 0.0026], [0.1, 0.0029], [0.14, 0.0022], [0.24, 0.0022], [0.28, 0.0028], [0.36, 0.0028], [0.4, 0.0022], [0.5, 0.0022], [0.54, 0.0028], [0.62, 0.0028], [0.66, 0.0022], [0.9, 0.0022], [1, 0.0028]],
  beaded: [[0, 0.0026], [0.08, 0.0021], [0.19, 0.0033], [0.3, 0.0021], [0.41, 0.0033], [0.52, 0.0021], [0.63, 0.0033], [0.74, 0.0021], [0.88, 0.0022], [1, 0.0028]],
  flared: [[0, 0.0026], [0.1, 0.0023], [0.5, 0.0019], [0.72, 0.0024], [0.88, 0.0037], [0.95, 0.0036], [1, 0.0028]]
} as const satisfies Record<string, Profile>;

/** Umriss eines Flügels: Länge ab Flightbeginn, Breite ab der Achse. */
export const FLIGHT_SHAPES = {
  ...FLIGHT_OUTLINES,
  standard: [[0, 0.002], [0.011, 0.0185], [0.015, 0.02], [0.034, 0.02], [0.04, 0.017], [0.044, 0.0095], [0.044, 0]],
  pear: [[0, 0.002], [0.008, 0.0055], [0.017, 0.0115], [0.025, 0.0165], [0.032, 0.0185], [0.038, 0.0175], [0.0425, 0.0125], [0.044, 0.005], [0.044, 0]],
  shield: [[0, 0.002], [0.009, 0.0145], [0.014, 0.018], [0.024, 0.0185], [0.033, 0.016], [0.04, 0.0095], [0.044, 0.002], [0.044, 0]],
  swallow: [[0, 0.002], [0.014, 0.0115], [0.027, 0.0175], [0.044, 0.02], [0.037, 0.0105], [0.033, 0]],
  bat: [[0, 0.002], [0.009, 0.0135], [0.0155, 0.0195], [0.0215, 0.0152], [0.0275, 0.0192], [0.0335, 0.0142], [0.044, 0.0175], [0.0385, 0]],
  diamond: [[0, 0.002], [0.0225, 0.0198], [0.044, 0.0028], [0.044, 0]],
  sail: [[0, 0.002], [0.006, 0.0125], [0.013, 0.0175], [0.026, 0.0195], [0.044, 0.0165], [0.041, 0]]
} as const satisfies Record<string, Profile>;

export type GripPattern = 'ring' | 'knurl' | 'spiral' | 'shark' | 'micro' | 'grooves' | 'smooth';
export type TipKind = 'classic' | 'needle' | 'grip' | 'rings' | 'stepped';
export type MotifId =
  | 'stripes' | 'rays' | 'waves' | 'lightning' | 'honeycomb' | 'gears' | 'scales'
  | 'flames' | 'stars' | 'crown' | 'leaves' | 'circuit' | 'feather'
  | 'creature' | 'fireflies' | 'digits' | 'puffs' | 'bite' | 'beams'
  | 'anchor' | 'hearts' | 'jewels' | 'mugs';

export type MaterialId = 'tungsten' | 'brass' | 'blackOxide' | 'titanGold' | 'copper' | 'enamel';

export interface Surface {
  material: MaterialId;
  color: string;
  metalness: number;
  roughness: number;
}

const TUNGSTEN: Surface = { material: 'tungsten', color: '#9aa1a8', metalness: 0.95, roughness: 0.32 };
const BRASS: Surface = { material: 'brass', color: '#c79a4b', metalness: 0.95, roughness: 0.3 };
const BLACK_OXIDE: Surface = { material: 'blackOxide', color: '#26282c', metalness: 0.7, roughness: 0.48 };
const TITAN_GOLD: Surface = { material: 'titanGold', color: '#e3b34a', metalness: 1, roughness: 0.2 };
const COPPER: Surface = { material: 'copper', color: '#c0714a', metalness: 0.95, roughness: 0.27 };
const enamel = (color: string): Surface => ({ material: 'enamel', color, metalness: 0.1, roughness: 0.16 });

export interface DartSet {
  id: string;
  name: string;
  story: string;
  barrel: { outline: keyof typeof BARREL_OUTLINES; surface: Surface };
  /** Abschnitte des Barrels mit Muster, in Metern ab der Spitze. Dazwischen bleibt es glatt. */
  grip: { pattern: GripPattern; surface: Surface; zones: readonly (readonly [from: number, to: number])[] };
  tip: { shape: TipKind; surface: Surface };
  shaft: { shape: keyof typeof SHAFT_SHAPES; lengthMm: number; color: string };
  flight: { shape: keyof typeof FLIGHT_SHAPES; motif: MotifId; colors: { ground: string; main: string; accent: string }; /** Leuchtet von selbst, 0 bis 1. */ glow?: number };
  stats: DartStats;
}

const stats = (weightG: number, precision: number, stability: number, speed: number, forgiveness: number): DartStats => ({
  precision,
  stability,
  speed,
  forgiveness,
  weightG
});

/**
 * Die vier Werte ergeben immer `STAT_BUDGET`. Gewicht beruhigt den Arm, macht den Dart aber langsamer.
 * Nach jeder Änderung an Werten oder Gewicht: node tools/balance/dartSets.mjs normal
 */
export const DART_SETS: readonly DartSet[] = [
  {
    id: 'stammgast',
    name: 'Stammgast',
    story: 'Steckt seit Jahren im Glas neben dem Zapfhahn und kennt jeden im Lokal.',
    barrel: { outline: 'straight', surface: BRASS },
    grip: { pattern: 'ring', surface: BRASS, zones: [[0.0375, 0.078]] },
    tip: { shape: 'classic', surface: TUNGSTEN },
    shaft: { shape: 'waisted', lengthMm: 40, color: '#1f4a3a' },
    flight: { shape: 'standard', motif: 'stripes', colors: { ground: '#1f5c45', main: '#efe3c2', accent: '#c79a4b' } },
    stats: stats(23, 68, 66, 64, 62)
  },
  {
    id: 'nadeloehr',
    name: 'Nadelöhr',
    story: 'Ein Uhrmacher schliff ihn für eine Wette. Er hat sie gewonnen.',
    barrel: { outline: 'tapered', surface: TUNGSTEN },
    grip: { pattern: 'micro', surface: TUNGSTEN, zones: [[0.046, 0.078]] },
    tip: { shape: 'needle', surface: TUNGSTEN },
    shaft: { shape: 'cone', lengthMm: 42, color: '#e8ecef' },
    flight: { shape: 'slim', motif: 'rays', colors: { ground: '#f2f4f5', main: '#b3202c', accent: '#1b1d21' } },
    stats: stats(22, 82, 60, 60, 58)
  },
  {
    id: 'ankerwache',
    name: 'Ankerwache',
    story: 'Liegt so ruhig in der Hand wie ein Kutter im Hafen, auch bei Seegang.',
    barrel: { outline: 'torpedo', surface: COPPER },
    grip: { pattern: 'grooves', surface: COPPER, zones: [[0.041, 0.06]] },
    tip: { shape: 'grip', surface: BLACK_OXIDE },
    shaft: { shape: 'straight', lengthMm: 38, color: '#14304f' },
    flight: { shape: 'sail', motif: 'waves', colors: { ground: '#14304f', main: '#4f93b8', accent: '#f0ead8' } },
    stats: stats(26, 60, 80, 58, 62)
  },
  {
    id: 'blitzpost',
    name: 'Blitzpost',
    story: 'Kaum losgelassen, schon zugestellt. Der Donner kommt später.',
    barrel: { outline: 'pencil', surface: BLACK_OXIDE },
    grip: { pattern: 'spiral', surface: enamel('#ffd21f'), zones: [[0.042, 0.052], [0.06, 0.07]] },
    tip: { shape: 'needle', surface: BLACK_OXIDE },
    shaft: { shape: 'cone', lengthMm: 34, color: '#ffd21f' },
    flight: { shape: 'delta', motif: 'lightning', colors: { ground: '#1a1c22', main: '#ffd21f', accent: '#ffffff' } },
    stats: stats(22, 62, 64, 76, 58)
  },
  {
    id: 'brummbaer',
    name: 'Brummbär',
    story: 'Dick, gemütlich und nie lange böse, wenn der Wurf danebengeht.',
    barrel: { outline: 'bomb', surface: BRASS },
    grip: { pattern: 'knurl', surface: BLACK_OXIDE, zones: [[0.04, 0.06]] },
    tip: { shape: 'classic', surface: BLACK_OXIDE },
    shaft: { shape: 'straight', lengthMm: 44, color: '#5a3518' },
    flight: { shape: 'pear', motif: 'honeycomb', colors: { ground: '#5a3518', main: '#f0a82a', accent: '#ffe29a' } },
    stats: stats(24, 58, 62, 60, 80)
  },
  {
    id: 'uhrwerk',
    name: 'Uhrwerk',
    story: 'Tick, Tack, Triple. Jeder Wurf läuft ab wie der vorige.',
    barrel: { outline: 'ringed', surface: TUNGSTEN },
    grip: { pattern: 'micro', surface: BRASS, zones: [[0.045, 0.0475], [0.059, 0.0615], [0.073, 0.0755]] },
    tip: { shape: 'classic', surface: BRASS },
    shaft: { shape: 'ribbed', lengthMm: 40, color: '#2a2622' },
    flight: { shape: 'shield', motif: 'gears', colors: { ground: '#2a2622', main: '#c79a4b', accent: '#7f8b91' } },
    stats: stats(24, 72, 72, 56, 60)
  },
  {
    id: 'haifischbecken',
    name: 'Haifischbecken',
    story: 'Die Kerben greifen wie Zähne. Wer ihn hält, lässt nur mit Absicht los.',
    barrel: { outline: 'fin', surface: BLACK_OXIDE },
    grip: { pattern: 'shark', surface: TUNGSTEN, zones: [[0.0425, 0.0525], [0.056, 0.076]] },
    tip: { shape: 'grip', surface: TUNGSTEN },
    shaft: { shape: 'waisted', lengthMm: 36, color: '#0e2a33' },
    flight: { shape: 'swallow', motif: 'scales', colors: { ground: '#0e2a33', main: '#5f8794', accent: '#e4eef0' } },
    stats: stats(23, 74, 60, 70, 56)
  },
  {
    id: 'drachenglut',
    name: 'Drachenglut',
    story: 'Frisch aus der Esse und angeblich noch warm. Bitte nicht anpusten.',
    barrel: { outline: 'scalloped', surface: enamel('#b3171c') },
    grip: { pattern: 'grooves', surface: TITAN_GOLD, zones: [[0.0415, 0.0455], [0.0495, 0.0535], [0.0575, 0.0615], [0.0655, 0.0695]] },
    tip: { shape: 'classic', surface: TITAN_GOLD },
    shaft: { shape: 'ribbed', lengthMm: 38, color: '#2b0d0c' },
    flight: { shape: 'kite', motif: 'flames', colors: { ground: '#2b0d0c', main: '#e8432e', accent: '#ffc247' } },
    stats: stats(22, 62, 62, 72, 64)
  },
  {
    id: 'nordlicht',
    name: 'Nordlicht',
    story: 'Zieht still seine Bahn und leuchtet erst, wenn es ganz ruhig wird.',
    barrel: { outline: 'reversed', surface: enamel('#12303a') },
    grip: { pattern: 'spiral', surface: enamel('#49e0a5'), zones: [[0.044, 0.074]] },
    tip: { shape: 'needle', surface: TUNGSTEN },
    shaft: { shape: 'cone', lengthMm: 46, color: '#49e0a5' },
    flight: { shape: 'pear', motif: 'waves', colors: { ground: '#0c1c2c', main: '#49e0a5', accent: '#8a6ff0' } },
    stats: stats(21, 70, 74, 60, 56)
  },
  {
    id: 'mitternacht',
    name: 'Mitternacht',
    story: 'Für das letzte Leg des Abends, wenn alle anderen schon müde sind.',
    barrel: { outline: 'waisted', surface: BLACK_OXIDE },
    grip: { pattern: 'ring', surface: BLACK_OXIDE, zones: [[0.0375, 0.0465], [0.0665, 0.077]] },
    tip: { shape: 'classic', surface: BLACK_OXIDE },
    shaft: { shape: 'straight', lengthMm: 42, color: '#191b3a' },
    flight: { shape: 'standard', motif: 'stars', colors: { ground: '#191b3a', main: '#f5e6a8', accent: '#6c74c9' } },
    stats: stats(25, 64, 70, 56, 70)
  },
  {
    id: 'thronfolger',
    name: 'Thronfolger',
    story: 'Trägt die Krone schon auf dem Flight. Den Titel musst du noch holen.',
    barrel: { outline: 'royal', surface: TITAN_GOLD },
    grip: { pattern: 'knurl', surface: TITAN_GOLD, zones: [[0.0415, 0.073]] },
    tip: { shape: 'classic', surface: TITAN_GOLD },
    shaft: { shape: 'waisted', lengthMm: 40, color: '#4a1236' },
    flight: { shape: 'shield', motif: 'crown', colors: { ground: '#4a1236', main: '#e3b34a', accent: '#fff3cf' } },
    stats: stats(24, 76, 64, 64, 56)
  },
  {
    id: 'waldlaeufer',
    name: 'Waldläufer',
    story: 'Findet auf jedem Pfad zurück, auch wenn der Arm mal falsch abbiegt.',
    barrel: { outline: 'teardrop', surface: COPPER },
    grip: { pattern: 'ring', surface: enamel('#2f5a34'), zones: [[0.0385, 0.0585]] },
    tip: { shape: 'grip', surface: COPPER },
    shaft: { shape: 'straight', lengthMm: 44, color: '#4b3a24' },
    flight: { shape: 'pear', motif: 'leaves', colors: { ground: '#2f5a34', main: '#9cc25a', accent: '#d98a3d' } },
    stats: stats(22, 58, 66, 60, 76)
  },
  {
    id: 'neonregen',
    name: 'Neonregen',
    story: 'Aus einer Spielhalle, die nur bei Regen geöffnet hat.',
    barrel: { outline: 'hourglass', surface: enamel('#ff2f92') },
    grip: { pattern: 'micro', surface: BLACK_OXIDE, zones: [[0.0425, 0.0695]] },
    tip: { shape: 'needle', surface: BLACK_OXIDE },
    shaft: { shape: 'ribbed', lengthMm: 36, color: '#22e3f0' },
    flight: { shape: 'slim', motif: 'circuit', colors: { ground: '#16122b', main: '#22e3f0', accent: '#ff2f92' } },
    stats: stats(20, 60, 66, 68, 66)
  },
  {
    id: 'bergkristall',
    name: 'Bergkristall',
    story: 'Stufe für Stufe gedreht, kühl im Griff und klar in der Linie.',
    barrel: { outline: 'stepped', surface: TUNGSTEN },
    grip: { pattern: 'grooves', surface: enamel('#8fd3ea'), zones: [[0.0465, 0.057], [0.0585, 0.069]] },
    tip: { shape: 'needle', surface: TUNGSTEN },
    shaft: { shape: 'cone', lengthMm: 40, color: '#dff4fb' },
    flight: { shape: 'kite', motif: 'rays', colors: { ground: '#dff4fb', main: '#5aa9cf', accent: '#28486a' } },
    stats: stats(25, 78, 58, 66, 58)
  },
  {
    id: 'federleicht',
    name: 'Federleicht',
    story: 'Achtzehn Gramm Übermut. Man wirft ihn nicht, man lässt ihn gehen.',
    barrel: { outline: 'quill', surface: enamel('#f4efe4') },
    grip: { pattern: 'smooth', surface: COPPER, zones: [[0.0465, 0.0545]] },
    tip: { shape: 'classic', surface: COPPER },
    shaft: { shape: 'cone', lengthMm: 46, color: '#d9c7a8' },
    flight: { shape: 'swallow', motif: 'feather', colors: { ground: '#f4efe4', main: '#3f6f8f', accent: '#c0714a' } },
    stats: stats(18, 60, 76, 58, 66)
  },
  {
    id: 'dampfhammer',
    name: 'Dampfhammer',
    story: 'Achtundzwanzig Gramm aus der alten Schmiede. Die Scheibe hört ihn kommen.',
    barrel: { outline: 'hammer', surface: BLACK_OXIDE },
    grip: { pattern: 'knurl', surface: COPPER, zones: [[0.0355, 0.0475], [0.0625, 0.068]] },
    tip: { shape: 'grip', surface: TUNGSTEN },
    shaft: { shape: 'straight', lengthMm: 34, color: '#3a3d42' },
    flight: { shape: 'standard', motif: 'gears', colors: { ground: '#3a3d42', main: '#c0714a', accent: '#15161a' } },
    stats: stats(28, 60, 58, 74, 68)
  },
  {
    id: 'pixelpfeil',
    name: 'Pixelpfeil',
    story: 'Aus genau 1.024 Punkten gebaut. Einer fehlt, und niemand weiß, welcher.',
    barrel: { outline: 'pixel', surface: enamel('#2b2f6b') },
    grip: { pattern: 'grooves', surface: enamel('#46ffb4'), zones: [[0.0415, 0.05], [0.0615, 0.07]] },
    tip: { shape: 'classic', surface: TUNGSTEN },
    shaft: { shape: 'straight', lengthMm: 38, color: '#46e0a4' },
    flight: { shape: 'standard', motif: 'creature', colors: { ground: '#14163a', main: '#46ffb4', accent: '#ff4f9e' }, glow: 0.55 },
    stats: stats(22, 66, 62, 70, 62)
  },
  {
    id: 'gluehwurm',
    name: 'Glühwurm',
    story: 'Findet den Weg zur Scheibe auch bei Stromausfall. Im Juli ist er kaum zu halten.',
    barrel: { outline: 'lantern', surface: BLACK_OXIDE },
    grip: { pattern: 'micro', surface: enamel('#c8ff5a'), zones: [[0.0635, 0.0715]] },
    tip: { shape: 'needle', surface: BLACK_OXIDE },
    shaft: { shape: 'waisted', lengthMm: 42, color: '#b4ec4a' },
    flight: { shape: 'pear', motif: 'fireflies', colors: { ground: '#0f2418', main: '#c8ff5a', accent: '#fff3a0' }, glow: 0.8 },
    stats: stats(20, 62, 72, 60, 66)
  },
  {
    id: 'highscore',
    name: 'Highscore',
    story: 'Steht seit 1987 auf Platz eins. Unter drei Buchstaben, die keiner mehr kennt.',
    barrel: { outline: 'trophy', surface: TITAN_GOLD },
    grip: { pattern: 'ring', surface: TITAN_GOLD, zones: [[0.0365, 0.044], [0.0665, 0.0745]] },
    tip: { shape: 'grip', surface: TUNGSTEN },
    shaft: { shape: 'ribbed', lengthMm: 40, color: '#c4263c' },
    flight: { shape: 'shield', motif: 'digits', colors: { ground: '#3a0d1c', main: '#ffc83a', accent: '#ff5a4a' }, glow: 0.45 },
    stats: stats(21, 74, 60, 62, 64)
  },
  {
    id: 'zuckerwatte',
    name: 'Zuckerwatte',
    story: 'Riecht nach Rummelplatz und klebt an der Scheibe. Fingerabdrücke inklusive.',
    barrel: { outline: 'candy', surface: enamel('#ff9fcf') },
    grip: { pattern: 'spiral', surface: enamel('#fff2f8'), zones: [[0.036, 0.0625]] },
    tip: { shape: 'classic', surface: TUNGSTEN },
    shaft: { shape: 'cone', lengthMm: 36, color: '#8fd8ff' },
    flight: { shape: 'sail', motif: 'puffs', colors: { ground: '#8fd8ff', main: '#ff9fcf', accent: '#fff2f8' }, glow: 0.2 },
    stats: stats(22, 60, 68, 60, 72)
  },
  {
    id: 'muenzfresser',
    name: 'Münzfresser',
    story: 'Fiel hinter den Automaten und kam mit sieben Mark fünfzig wieder hervor.',
    barrel: { outline: 'coins', surface: BRASS },
    grip: { pattern: 'knurl', surface: BRASS, zones: [[0.0375, 0.041], [0.0475, 0.051], [0.0575, 0.061]] },
    tip: { shape: 'grip', surface: BLACK_OXIDE },
    shaft: { shape: 'straight', lengthMm: 35, color: '#4a2a86' },
    flight: { shape: 'delta', motif: 'bite', colors: { ground: '#2c1656', main: '#ffb62e', accent: '#f4efe4' }, glow: 0.35 },
    stats: stats(22, 64, 66, 58, 72)
  },
  {
    id: 'laserlicht',
    name: 'Laserlicht',
    story: 'Ein gerader Strich von der Hand bis ins Ziel. Der Rest ist Nebelmaschine.',
    barrel: { outline: 'beam', surface: TUNGSTEN },
    grip: { pattern: 'shark', surface: enamel('#ff2f92'), zones: [[0.0375, 0.0525], [0.0585, 0.072]] },
    tip: { shape: 'needle', surface: TITAN_GOLD },
    shaft: { shape: 'cone', lengthMm: 44, color: '#25d7ff' },
    flight: { shape: 'slim', motif: 'beams', colors: { ground: '#120a24', main: '#25d7ff', accent: '#ff2f92' }, glow: 0.9 },
    stats: stats(23, 74, 62, 66, 58)
  },
  {
    id: 'klabauter',
    name: 'Klabauter',
    story: 'Aus dem Fass, das bei Sturm als Einziges an Bord blieb. Klopft nachts dreimal.',
    barrel: { outline: 'keg', surface: { material: 'copper', color: '#8f5a34', metalness: 0.55, roughness: 0.42 } },
    grip: { pattern: 'ring', surface: BRASS, zones: [[0.0405, 0.0465], [0.0525, 0.0585]] },
    tip: { shape: 'grip', surface: BLACK_OXIDE },
    shaft: { shape: 'flared', lengthMm: 38, color: '#0f3b46' },
    flight: { shape: 'sail', motif: 'anchor', colors: { ground: '#0f3b46', main: '#f0e2bd', accent: '#e07a3a' } },
    stats: stats(26, 62, 72, 58, 68)
  },
  {
    id: 'lebkuchenherz',
    name: 'Lebkuchenherz',
    story: 'Auf der Rückseite steht „Bist a Depp, aber triffst“. Der Zuckerguss hält seit drei Sommern.',
    barrel: { outline: 'bauble', surface: enamel('#8c4a22') },
    grip: { pattern: 'spiral', surface: enamel('#fff4e2'), zones: [[0.0385, 0.0455], [0.053, 0.06]] },
    tip: { shape: 'classic', surface: TITAN_GOLD },
    shaft: { shape: 'beaded', lengthMm: 40, color: '#d9333f' },
    flight: { shape: 'pear', motif: 'hearts', colors: { ground: '#fff4e2', main: '#d9333f', accent: '#5aa7d8' } },
    stats: stats(21, 64, 60, 68, 68)
  },
  {
    id: 'kronjuwel',
    name: 'Kronjuwel',
    story: 'Liegt sonst hinter Panzerglas im Kronenpalast. Fass ihn an, solange keiner guckt.',
    barrel: { outline: 'sceptre', surface: TITAN_GOLD },
    grip: { pattern: 'shark', surface: enamel('#1c3fa8'), zones: [[0.0435, 0.0665]] },
    tip: { shape: 'needle', surface: TITAN_GOLD },
    shaft: { shape: 'waisted', lengthMm: 42, color: '#1c2f7a' },
    flight: { shape: 'kite', motif: 'jewels', colors: { ground: '#131f54', main: '#e3b34a', accent: '#7fd6ff' } },
    stats: stats(24, 76, 70, 58, 56)
  },
  {
    id: 'letzterunde',
    name: 'Letzte Runde',
    story: 'Aus dem alten Zapfhahn vom Pfeil gedreht. Trägt neun kleine Kerben, eine für jeden Dart von 1994.',
    barrel: { outline: 'tap', surface: BRASS },
    grip: { pattern: 'grooves', surface: enamel('#4a2415'), zones: [[0.0425, 0.0685]] },
    tip: { shape: 'classic', surface: BRASS },
    shaft: { shape: 'beaded', lengthMm: 39, color: '#8c1f1a' },
    flight: { shape: 'shield', motif: 'mugs', colors: { ground: '#15402f', main: '#f2a72c', accent: '#fff3d6' } },
    stats: stats(25, 70, 74, 54, 62)
  }
];

/** Frühere Barrel-Typen aus alten Spielständen. Das passende Set hat dieselben Werte. */
const SET_FOR_BARREL: Record<string, string | undefined> = {
  allround: 'stammgast',
  praezision: 'nadeloehr',
  ruhe: 'ankerwache',
  tempo: 'blitzpost',
  gutmuetig: 'brummbaer',
  kontrolle: 'uhrwerk'
};

/** Versteht auch die früheren Barrel-Kennungen. Unbekanntes ergibt das erste Set. */
export const dartSetById = (id: string): DartSet => {
  const wanted = SET_FOR_BARREL[id] ?? id;
  return DART_SETS.find((set) => set.id === wanted) ?? DART_SETS[0];
};
