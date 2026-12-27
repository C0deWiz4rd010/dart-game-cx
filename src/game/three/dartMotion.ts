import type { DartStats } from '../throw/dartStats';
import type { Vec3 } from '../throw/flightPath';

// Wie sich ein Dart bewegt, wenn die Regeln längst fertig sind: Pendeln im Flug, Nachzittern, Schatten. Reine Rechnung, der Trefferpunkt bleibt immer gleich.

export type Feel = Pick<DartStats, 'weightG' | 'stability'>;

/** So lange zittert ein Dart höchstens nach. */
export const QUIVER_MS = 380;
/** Dichter steckende Nachbarn wackeln mit. */
export const NEIGHBOUR_M = 0.014;
const REFERENCE_G = 23;
const DEG = Math.PI / 180;

/** Ausschlag um die Spitze in Bogenmaß. Leichte Darts flattern schnell, schwere nicken träge. */
export const quiverAt = (ms: number, { weightG }: Pick<Feel, 'weightG'>, strength = 1): number => {
  if (ms >= QUIVER_MS || ms < 0) return 0;
  const heavy = weightG / REFERENCE_G;
  const hz = 13 / heavy ** 1.5;
  // Zum Ende hin wirklich null, sonst bliebe ein kleiner Ruck.
  const fade = Math.exp(-ms / (95 * heavy)) * (1 - ms / QUIVER_MS);
  return strength * 4.2 * DEG * fade * Math.sin(2 * Math.PI * hz * (ms / 1000));
};

/** Drehung um die eigene Achse nach diesem Anteil des Flugs. Jeder Dart steckt am Ende etwas anders. */
export const rollAt = (share: number, id: number): number => (1.4 + 0.6 * Math.sin(id * 5.3)) * Math.PI * share;

/** Pendeln quer zur Bahn, das bis zum Einschlag zur Ruhe kommt. Ruhige Darts liegen fast still in der Luft. */
export const wobbleAt = (share: number, id: number, { stability }: Pick<Feel, 'stability'>): { x: number; y: number } => {
  const calm = Math.min(Math.max((stability - 40) / 50, 0), 1);
  const size = (5.5 - 4 * calm) * DEG * (1 - Math.min(share, 1)) ** 1.4;
  const turn = 2 * Math.PI * 2.3 * share + id * 1.7;
  return { x: size * Math.sin(turn), y: size * 0.7 * Math.cos(turn) };
};

// --- Schatten auf der Scheibe ----------------------------------------------

/** Richtung, in die der Schatten je Meter Abstand fällt. Passt zur Hauptlampe oben rechts, ist aber auf ein Drittel gekürzt, damit die Felder lesbar bleiben. */
const FALL = { x: -0.15, y: -0.31 };
/** Von hier an ist der Dart zu weit weg für einen Schatten. */
const FAR_M = 0.9;
const DARKEST = 0.35;

export interface ShadowSpot {
  tip: { x: number; y: number };
  tail: { x: number; y: number };
  /** Halbe Breite am Flight. */
  half: number;
  alpha: number;
}

/** Schatten eines Darts zwischen Spitze und Flight-Ende. Beim Einschlag treffen sich Schatten und Spitze. */
export const shadowOf = (tip: Vec3, tail: Vec3): ShadowSpot | null => {
  const height = Math.max(tip.z, 0);
  if (height >= FAR_M) return null;
  const near = 1 - height / FAR_M;
  const cast = ({ x, y, z }: Vec3): { x: number; y: number } => ({ x: x + FALL.x * Math.max(z, 0), y: y + FALL.y * Math.max(z, 0) });
  return { tip: cast(tip), tail: cast(tail), half: 0.016 + 0.03 * (1 - near), alpha: DARKEST * near * near };
};

// --- Abpraller -------------------------------------------------------------

export interface Falling {
  /** Höhe und Geschwindigkeit in Metern. */
  y: number;
  velocity: Vec3;
  /** Wie oft er schon aufgekommen ist. */
  bounces: number;
}

/** Höhe eines liegenden Darts, er ruht auf Barrel und Flight. */
export const FLOOR_Y = 0.012;

/** Ein Schritt freier Fall. Er hüpft einmal, dann bleibt er liegen. */
export const fallStep = (body: Falling, dt: number): Falling => {
  if (body.bounces >= 2) return body;
  const velocity = { ...body.velocity, y: body.velocity.y - 9.81 * dt };
  const y = body.y + velocity.y * dt;
  if (y > FLOOR_Y) return { ...body, y, velocity };
  const bounces = body.bounces + 1;
  const k = bounces >= 2 ? 0 : 0.35;
  return { y: FLOOR_Y, bounces, velocity: { x: velocity.x * k * 1.4, y: Math.abs(velocity.y) * k * 0.7, z: velocity.z * k * 1.4 } };
};

// --- Abräumen --------------------------------------------------------------

/** Abstand, in dem die Darts nacheinander gezogen werden, passend zum Geräusch. */
export const PULL_GAP_MS = 110;
const PULL_MS = 240;

/** Weg eines gezogenen Darts nach vorn und nach unten aus dem Bild, `null` wenn er weg ist. */
export const pulledTo = (ms: number): { back: number; down: number } | null => {
  if (ms >= PULL_MS) return null;
  const k = Math.max(ms, 0) / PULL_MS;
  return { back: 0.32 * k * k * (3 - 2 * k), down: 0.5 * k ** 3 };
};
