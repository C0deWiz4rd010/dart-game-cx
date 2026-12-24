// Umrisse des Darts in Metern. Einzige Quelle für das Spielmodell und die Blender-Werkstatt.
// Abstände zählen ab der Spitze nach hinten.

export type Profile = ReadonlyArray<readonly [distance: number, radius: number]>;

export const DART_LENGTH = 0.168;
export const DART_PENETRATION = 0.01;
export const GRIP_Z = -0.058;
/** Länge von Spitze und Barrel zusammen. Die gebackenen Griffmuster decken genau diesen Teil ab. */
export const METAL_LENGTH = 0.084;
export const BARREL_RADIUS = 0.00455;
/** Bereich des Barrels mit Griffmuster. */
export const GRIP_RANGE: readonly [number, number] = [0.0375, 0.078];
export const FLIGHT_START = 0.124;
export const FLIGHT_LENGTH = 0.044;
export const FLIGHT_WIDTH = 0.02;
const TIP_LENGTH = 0.032;

const scaled = (points: ReadonlyArray<readonly [number, number]>): Profile => points.map(([d, k]) => [d, k * BARREL_RADIUS] as const);

export const BARREL_PROFILES = {
  straight: scaled([[0.031, 0.3], [0.0335, 0.72], [0.036, 1], [0.05, 1], [0.066, 1], [0.0795, 1], [0.0815, 0.88], [0.084, 0.55]]),
  torpedo: scaled([[0.031, 0.3], [0.0335, 0.62], [0.038, 0.95], [0.046, 1.18], [0.056, 1.12], [0.07, 0.84], [0.0815, 0.66], [0.084, 0.55]]),
  tapered: scaled([[0.031, 0.3], [0.0335, 0.7], [0.036, 0.86], [0.05, 0.98], [0.066, 1.08], [0.079, 1.05], [0.0815, 0.9], [0.084, 0.55]])
} as const;

const tip = (r: number, collar: number): Profile => [[0, 0.00005], [0.006, r * 0.62], [0.014, r], [TIP_LENGTH - 0.002, r], [TIP_LENGTH, r * collar]];

export const TIP_PROFILES = {
  classic: tip(0.0011, 1.35),
  needle: tip(0.0009, 1.35),
  grip: tip(0.0011, 1.9)
} as const;

export const SHAFT_PROFILE: Profile = [
  [0.083, 0.0024], [0.086, 0.0029], [0.09, 0.0024], [0.118, 0.0022], [0.123, 0.0028], [0.131, 0.0026], [0.1315, 0.0004]
];

/** Umriss eines Flügels: Länge ab FLIGHT_START, Breite ab der Achse. */
export const FLIGHT_OUTLINES = {
  kite: [[0, 0.002], [0.015, 0.0165], [0.022, 0.0195], [0.032, 0.0195], [0.044, 0.011], [0.044, 0]],
  slim: [[0, 0.002], [0.012, 0.0125], [0.036, 0.0135], [0.044, 0.009], [0.044, 0]],
  delta: [[0, 0.002], [0.03, 0.02], [0.044, 0.0185], [0.038, 0]]
} as const satisfies Record<string, Profile>;
