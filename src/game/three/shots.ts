import type { Vec3 } from '../throw/flightPath';
import { BULL_WORLD, OCHE_Z } from './units';

/** Wer im Bild ist: der Spieler selbst oder sein Gegenüber, also Gegner oder Gast. */
export type Who = 'self' | 'rival';

/** So weit stehen beide im Zweierbild neben der Mitte. */
export const DUEL_X = 0.36;

/** Kameraeinstellungen für die Figuren an der Linie. Beim eigenen Zielen gilt keine davon. */
export type Shot =
  /** Der Gegner von vorn, Hüfte bis über die Wurfhand. */
  | { kind: 'rival' }
  /** Nah an der Scheibe. `from` ist das Ziel, `to` der Einschlag, beide sollen im Bild sein. */
  | { kind: 'impact'; from: Vec3; to: Vec3 }
  /** Gesicht und Oberkörper, `wide` für große Gesten. */
  | { kind: 'reaction'; wide: boolean; who?: Who }
  /** Die Kamera fährt im Bogen um den Sieger. */
  | { kind: 'winner'; who: Who; ms: number }
  /** Einmarsch im Palast: Die Figur kommt über den Laufsteg, die Kamera weicht vor ihr zurück. */
  | { kind: 'march'; who: Who; ms: number }
  /** Siegerehrung im Palast: tief von vorn, über dem erhobenen Pokal leuchtet der Name. */
  | { kind: 'crown'; who: Who; ms: number }
  /** Der eigene Wurf von schräg vorn, der ganze Wurfarm ist im Bild. */
  | { kind: 'throw'; who: Who }
  /** Beide nebeneinander, für Auftritt und Ergebnis. */
  | { kind: 'duel' }
  /** Beide zueinander gedreht, nah genug für ihre Hände. */
  | { kind: 'meet' }
  /** Die Scheibe schräg von der Seite, als ruhiges Bild hinter Menüs. */
  | { kind: 'board' }
  /** Zeitlupe: neben dem fliegenden Dart her, am Ende nah an der Scheibe. `near` 0..1. */
  | { kind: 'replay'; at: Vec3; near: number }
  /** Der Gegner mit viel Kneipe drumherum, hinter Menüs. */
  | { kind: 'lounge' };

/** Beide stehen nebeneinander im Bild. */
export const isPair = (shot: Shot | null): boolean => shot?.kind === 'duel' || shot?.kind === 'meet';

export interface Subject {
  heightM: number;
  /** +1 wirft rechts, −1 links. Die Kamera steht auf der anderen Seite, sonst verdeckt der Arm das Gesicht. */
  side: 1 | -1;
}

export interface View {
  eye: Vec3;
  target: Vec3;
  /** Halbe Bildgröße geteilt durch den Abstand. */
  tangents: { kx: number; ky: number };
}

/** Standfläche des Gegners: Fußspitzen an der Linie. */
export const RIVAL_Z = OCHE_Z + 0.12;

const view = (eye: Vec3, target: Vec3, halfW: number, halfH: number): View => {
  const distance = Math.hypot(target.x - eye.x, target.y - eye.y, target.z - eye.z);
  return { eye, target, tangents: { kx: halfW / distance, ky: halfH / distance } };
};

/** Der Weg über den Laufsteg, vom Portal bis kurz vor die Bühne. */
const MARCH = { from: 10.2, to: 4.9 };
export const marchZ = (drift: number): number => MARCH.from + (MARCH.to - MARCH.from) * drift;
/** Tempo in Metern je Sekunde. */
export const marchSpeed = (ms: number): number => ((MARCH.from - MARCH.to) * 1000) / ms;

/** `drift` 0..1 rückt die Kamera langsam heran, damit das Bild lebt. */
export const viewOf = (shot: Shot, { heightM: h, side }: Subject, drift = 0): View => {
  if (shot.kind === 'impact') {
    const target = { x: (shot.from.x + shot.to.x) / 2, y: (shot.from.y + shot.to.y) / 2, z: 0 };
    const half = 0.15 + Math.max(Math.abs(shot.from.x - shot.to.x), Math.abs(shot.from.y - shot.to.y)) / 2;
    return view({ x: target.x * 0.6 - side * 0.32, y: BULL_WORLD.y + 0.12, z: 1.05 - 0.05 * drift }, target, half, half);
  }
  if (shot.kind === 'replay') {
    const { at, near } = shot;
    const ease = near * near * (3 - 2 * near);
    const eye = { x: at.x + 0.34 - 0.1 * ease, y: at.y + 0.1 - 0.04 * ease, z: at.z + 0.5 - 0.16 * ease };
    return view(eye, { x: at.x, y: at.y - 0.01, z: at.z + 0.05 * (1 - ease) }, 0.17 - 0.05 * ease, 0.17 - 0.05 * ease);
  }
  if (shot.kind === 'board') {
    return view({ x: 0.62 - 0.1 * drift, y: 1.62, z: 1.25 }, { x: 0, y: BULL_WORLD.y, z: 0 }, 0.3, 0.3);
  }
  if (shot.kind === 'meet') {
    return view({ x: 0.1 - 0.12 * drift, y: h * 0.82, z: RIVAL_Z - 2 + 0.12 * drift }, { x: 0, y: h * 0.78, z: RIVAL_Z }, 0.6, h * 0.29);
  }
  if (shot.kind === 'duel') {
    return view({ x: 0.18 - 0.1 * drift, y: h * 0.86, z: RIVAL_Z - 2.15 + 0.1 * drift }, { x: 0, y: h * 0.76, z: RIVAL_Z }, 0.74, h * 0.34);
  }
  if (shot.kind === 'throw') {
    // Von der anderen Seite, sonst verdeckt der Arm das Gesicht. Etwas von unten, das macht den Wurf größer.
    return view({ x: -side * 0.95, y: h * 0.72, z: RIVAL_Z - 1.5 }, { x: side * 0.14, y: h * 0.84, z: RIVAL_Z - 0.16 }, 0.4, h * 0.25);
  }
  if (shot.kind === 'winner') {
    // Von schräg unten nach vorn, am Ende etwas näher. Arme und Hände bleiben im Bild.
    const ease = drift * (2 - drift);
    const angle = side * (0.62 - 0.8 * ease);
    const distance = 2.35 - 0.25 * ease;
    const eye = { x: -Math.sin(angle) * distance, y: h * (0.62 + 0.2 * ease), z: RIVAL_Z - Math.cos(angle) * distance };
    return view(eye, { x: 0, y: h * 0.74, z: RIVAL_Z - 0.05 }, 0.57 - 0.03 * ease, h * (0.4 - 0.03 * ease));
  }
  if (shot.kind === 'march') {
    // Tief und weit weg genug, dass über dem Kopf die Leinwand mit dem Namen steht.
    const z = marchZ(drift);
    return view({ x: side * (0.62 - 0.9 * drift), y: 0.95, z: z - 3.1 }, { x: 0, y: 1.32, z }, 0.95, 1.36);
  }
  if (shot.kind === 'crown') {
    const ease = drift * (2 - drift);
    return view({ x: side * (0.75 - 1.05 * ease), y: 0.95 - 0.1 * ease, z: RIVAL_Z - 3.1 + 0.35 * ease }, { x: 0, y: h * 0.78, z: RIVAL_Z }, 0.8 - 0.1 * ease, h * (0.76 - 0.08 * ease));
  }
  if (shot.kind === 'lounge') {
    return view({ x: -side * 0.8, y: h * 0.88, z: RIVAL_Z - 2.15 + 0.1 * drift }, { x: 0, y: h * 0.76, z: RIVAL_Z }, 0.5, h * 0.36);
  }
  if (shot.kind === 'reaction' && !shot.wide) {
    const target = { x: 0, y: h * 0.84, z: RIVAL_Z - 0.05 };
    return view({ x: -side * 0.4, y: h * 0.88, z: RIVAL_Z - 1.75 + 0.12 * drift }, target, 0.3, h * 0.2);
  }
  const target = { x: side * 0.06, y: h * 0.8, z: RIVAL_Z - 0.18 };
  return view({ x: -side * 0.8, y: h * 0.86, z: RIVAL_Z - 2.1 + 0.15 * drift }, target, 0.4, h * 0.3);
};
