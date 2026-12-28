import { ARCADE, ARCADE_PLACES, ARCADE_SEATS, ARCADE_VIEW, LOTTE } from './arcade';
import { PUB_VIEW, type ViewSpace } from './camera';
import { ENNO, HARBOUR, HARBOUR_PLACES, HARBOUR_SEATS, HARBOUR_VIEW } from './harbour';
import { PUB, type FloorPlan, type Spot } from './floor';
import { BENCH_Y, KALLE, PLACES, type Host, type Place } from './guests';
import { PALACE, PALACE_PLACES, PALACE_SEATS, PALACE_VIEW } from './palace';
import { BAR_PLACES, HALL_PLACES, type BarPlace } from './places';

/** Alle Orte, an denen gespielt wird. Durchs Festzelt läuft man nicht, dort wird nur geworfen. */
export type VenueId = SiteId | 'zelt';
export type SiteId = 'kneipe' | 'halle' | 'spielhalle' | 'palast' | 'hafen';

/** Ein Ort, durch den man gehen kann. */
export interface Site {
  plan: FloorPlan;
  /** Wo die Kamera hindarf. */
  view: ViewSpace;
  places: readonly BarPlace[];
  /** Wer immer da ist, in der Kneipe Kalle, in der Spielhalle Lotte, am Hafen Enno. */
  host: Host | null;
  /** Plätze der übrigen Gäste, vorn die wichtigsten. */
  seats: readonly Place[];
  /** Hier steht man, wenn man vom anderen Ort herüberkommt. */
  door: { at: Spot; heading: number };
  /** Licht auf den Figuren: von oben, vom Boden und die Lampe hinter der Kamera. */
  light: { sky: string; ground: string; power: number; lamp: string };
}

const TABLE_R = 0.21;

/** Die Bühne der Stadthalle, Lage wie in `halle.py` und `halle_teile.py`. `tests/barRoom.test.mjs` vergleicht sie mit der gebauten Datei. */
export const HALL: FloorPlan = {
  area: { minX: -6.9, maxX: 6.9, minZ: 0.1, maxZ: 3.58 },
  pillars: [
    // Tisch mit dem Pokal
    { x: 1.75, z: 3.35, r: TABLE_R },
    // Fernsehkamera
    { x: 4.9, z: 3, r: 0.4 }
  ],
  blocks: [
    // Transportkisten
    { minX: -7, maxX: -6.17, minZ: 0.24, maxZ: 1.2 },
    // Spielerbank
    { minX: 3.68, maxX: 5.72, minZ: -0.1, maxZ: 0.52 },
    // Lautsprecher
    { minX: -6.62, maxX: -5.98, minZ: 3.04, maxZ: 3.56 },
    { minX: 5.98, maxX: 6.62, minZ: 3.04, maxZ: 3.56 }
  ]
};

const HALL_VIEW: ViewSpace = {
  box: { minX: -6.6, maxX: 6.6, minY: 0.4, maxY: 2.9, minZ: 0.24, maxZ: 4.35 },
  solids: [
    { minX: -7, maxX: -6.07, minY: 0, maxY: 1.1, minZ: 0.14, maxZ: 1.3 },
    // Spielerbank mit der Tasche
    { minX: 3.58, maxX: 5.82, minY: 0, maxY: 1.2, minZ: 0, maxZ: 0.62 },
    { minX: 1.5, maxX: 2, minY: 0, maxY: 1.55, minZ: 3.1, maxZ: 3.6 },
    { minX: 4.5, maxX: 5.25, minY: 0, maxY: 1.72, minZ: 2.65, maxZ: 3.4 },
    { minX: -6.75, maxX: -5.85, minY: 0, maxY: 1.8, minZ: 2.9, maxZ: 3.7 },
    { minX: 5.85, maxX: 6.75, minY: 0, maxY: 1.8, minZ: 2.9, maxZ: 3.7 },
    // Lampe über dem Turnierplan
    { minX: -2.8, maxX: -1.4, minY: 2.15, maxY: 2.45, minZ: 0, maxZ: 0.3 }
  ]
};

/** Vorn wartet der nächste Gegner, er geht von dort mit zur Scheibe. */
const HALL_SEATS: readonly Place[] = [
  { x: 2.7, z: 1.5, heading: -1.45, pose: 'hold', meet: { x: 1.8, z: 1.62 } },
  { x: -4.2, z: 2.85, heading: 2.24, pose: 'hold', meet: { x: -3.5, z: 2.3 } },
  { x: 4.35, z: 0.3, heading: -0.12, pose: 'sit', seat: BENCH_Y, meet: { x: 4.1, z: 1.4 } },
  { x: -4, z: 0.24, heading: 0.1, pose: 'lean', meet: { x: -3.95, z: 1.2 } }
];

/** Durchs Festzelt geht niemand spazieren, in der Geschichte stehen dort aber Leute im Gang zwischen den Bierbänken. */
const TENT: Site = {
  plan: { area: { minX: -1.6, maxX: 1.6, minZ: 1, maxZ: 5 }, pillars: [], blocks: [] },
  view: { box: { minX: -3.4, maxX: 3.4, minY: 0.4, maxY: 2.9, minZ: 0.4, maxZ: 3.7 }, solids: [] },
  places: [],
  host: null,
  seats: [],
  door: { at: { x: 0, z: 2.6 }, heading: 0 },
  light: { sky: '#fff0d6', ground: '#6a3326', power: 1.2, lamp: '#ffe6c0' }
};

export const SITES: Record<SiteId, Site> = {
  kneipe: {
    plan: PUB,
    view: PUB_VIEW,
    places: BAR_PLACES,
    host: KALLE,
    seats: PLACES,
    door: { at: { x: 3.5, z: 0.95 }, heading: -1.2 },
    light: { sky: '#ffdcae', ground: '#4a2c18', power: 1.15, lamp: '#ffdcb0' }
  },
  halle: {
    plan: HALL,
    view: HALL_VIEW,
    places: HALL_PLACES,
    host: null,
    seats: HALL_SEATS,
    // Man kommt aus dem Bühnenausgang und schaut über die Bühne ins Publikum.
    door: { at: { x: -4.6, z: 1.35 }, heading: 1.05 },
    light: { sky: '#e6dcff', ground: '#2a2436', power: 1.2, lamp: '#fff0d8' }
  },
  spielhalle: {
    plan: ARCADE,
    view: ARCADE_VIEW,
    places: ARCADE_PLACES,
    host: LOTTE,
    seats: ARCADE_SEATS,
    door: { at: { x: 2.15, z: 2.2 }, heading: -1.75 },
    light: { sky: '#e3cfff', ground: '#3a1d52', power: 1.2, lamp: '#ffe4f2' }
  },
  palast: {
    plan: PALACE,
    view: PALACE_VIEW,
    places: PALACE_PLACES,
    host: null,
    seats: PALACE_SEATS,
    // Man kommt durch die Bühnentür in die Umkleide und schaut zum Durchgang auf die Bühne.
    door: { at: { x: -10.1, z: 1.35 }, heading: 1.35 },
    light: { sky: '#ffe6c8', ground: '#3a1620', power: 1.2, lamp: '#ffe8c4' }
  },
  hafen: {
    plan: HARBOUR,
    view: HARBOUR_VIEW,
    places: HARBOUR_PLACES,
    host: ENNO,
    seats: HARBOUR_SEATS,
    door: { at: { x: 3.42, z: 1.2 }, heading: -1.1 },
    light: { sky: '#ffdfb4', ground: '#23303a', power: 1.15, lamp: '#ffdcb0' }
  }
};

/** In einer Szene darf die Kamera auch über die Theke schauen, nur nicht durch Platte, Zapfhähne und Flaschen. */
const PUB_SCENE: ViewSpace = {
  box: { ...PUB_VIEW.box, maxZ: 5.78 },
  solids: [
    ...PUB_VIEW.solids,
    { minX: -4.4, maxX: 4.4, minY: 0, maxY: 1.32, minZ: 4.62, maxZ: 5.45 },
    ...[-1.3, 1.3].map((x) => ({ minX: x - 0.26, maxX: x + 0.26, minY: 1, maxY: 1.72, minZ: 4.98, maxZ: 5.28 }))
  ]
};

/** Im Hafen ebenso: Der Tresen ist ein halbes Boot, davor stehen Zapfsäule und Klabautermann. */
const HARBOUR_SCENE: ViewSpace = {
  box: { ...HARBOUR_VIEW.box, maxZ: 5.02 },
  solids: [
    ...HARBOUR_VIEW.solids,
    { minX: -2.6, maxX: 2.6, minY: 0, maxY: 1.28, minZ: 3.95, maxZ: 4.75 },
    { minX: -0.85, maxX: -0.4, minY: 1, maxY: 1.72, minZ: 4.2, maxZ: 4.62 },
    { minX: 1.65, maxX: 2.25, minY: 1, maxY: 1.75, minZ: 4.2, maxZ: 4.7 }
  ]
};

/** Wo Szenen spielen können. */
export const SCENE_SITES: Record<VenueId, Site> = { ...SITES, kneipe: { ...SITES.kneipe, view: PUB_SCENE }, hafen: { ...SITES.hafen, view: HARBOUR_SCENE }, zelt: TENT };
