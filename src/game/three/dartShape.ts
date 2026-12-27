// Umrisse des Darts in Metern. Einzige Quelle für das Spielmodell und die Blender-Werkstatt.
// Abstände zählen ab der Spitze nach hinten.

export type Profile = ReadonlyArray<readonly [distance: number, radius: number]>;

export const DART_PENETRATION = 0.01;
export const GRIP_Z = -0.058;
/** Hier geht die Spitze in das Barrel über. Länge und Form dahinter gehören zum Set, siehe `darts/form.ts`. */
export const BARREL_START = 0.031;
export const BARREL_RADIUS = 0.00455;
export const FLIGHT_LENGTH = 0.044;
export const FLIGHT_WIDTH = 0.02;

const scaled = (points: ReadonlyArray<readonly [number, number]>): Profile => points.map(([d, k]) => [d, k * BARREL_RADIUS] as const);

export const BARREL_PROFILES = {
  straight: scaled([[0.031, 0.3], [0.0335, 0.72], [0.036, 1], [0.05, 1], [0.066, 1], [0.0795, 1], [0.0815, 0.88], [0.084, 0.55]]),
  torpedo: scaled([[0.031, 0.3], [0.0335, 0.62], [0.038, 0.95], [0.046, 1.18], [0.056, 1.12], [0.07, 0.84], [0.0815, 0.66], [0.084, 0.55]]),
  tapered: scaled([[0.031, 0.3], [0.0335, 0.7], [0.036, 0.86], [0.05, 0.98], [0.066, 1.08], [0.079, 1.05], [0.0815, 0.9], [0.084, 0.55]])
} as const;

const tip = (r: number): Profile => [[0, 0.00005], [0.006, r * 0.62], [0.014, r], [0.03, r]];

export const TIP_PROFILES = {
  classic: tip(0.0011),
  needle: tip(0.0009),
  grip: tip(0.0012),
  /** Feine Ringe, die im Sisal halten. */
  rings: [[0, 0.00005], [0.006, 0.00068], [0.013, 0.0011], [0.0145, 0.0008], [0.016, 0.0013], [0.0175, 0.0008], [0.019, 0.0013], [0.0205, 0.0008], [0.022, 0.0013], [0.0235, 0.0008], [0.025, 0.0013], [0.03, 0.0012]],
  /** Vorn schlank, hinten kräftig. */
  stepped: [[0, 0.00005], [0.005, 0.0006], [0.0115, 0.00085], [0.0135, 0.0009], [0.0145, 0.0015], [0.0215, 0.0015], [0.0225, 0.0019], [0.03, 0.0019]],
  /** Kunststoff für den Automaten: vorn dünn genug für die Löcher, hinten ein kräftiger Kragen. */
  soft: [[0, 0.0003], [0.003, 0.0009], [0.011, 0.0012], [0.02, 0.0015], [0.0225, 0.0024], [0.0275, 0.0026], [0.03, 0.0019]]
} as const;

/** Umriss eines Flügels: Länge ab dem Beginn des Flights, Breite ab der Achse. */
export const FLIGHT_OUTLINES = {
  kite: [[0, 0.002], [0.015, 0.0165], [0.022, 0.0195], [0.032, 0.0195], [0.044, 0.011], [0.044, 0]],
  slim: [[0, 0.002], [0.012, 0.0125], [0.036, 0.0135], [0.044, 0.009], [0.044, 0]],
  delta: [[0, 0.002], [0.03, 0.02], [0.044, 0.0185], [0.038, 0]]
} as const satisfies Record<string, Profile>;
