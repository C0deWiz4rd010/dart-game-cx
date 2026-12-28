import { reach, type ViewSpace } from '../bar/camera';
import type { Vec3 } from '../throw/flightPath';

// Bildgestaltung der Szenen: Aus den Standorten der Leute wird ein Kamerablick, der niemanden verdeckt und in keiner Wand steckt.

export interface Head {
  x: number;
  z: number;
  /** Augenhöhe. */
  y: number;
}

export interface View {
  eye: Vec3;
  target: Vec3;
  /** Senkrechter Bildwinkel in Grad. */
  fov: number;
}

/** So viel Breite und Höhe muss mindestens ins Bild, in Metern. */
const FRAME = { close: { w: 0.78, h: 1 }, two: { w: 0.95, h: 1.3 } };
const FOV = { wide: 34, tall: 46 };
/** Näher heran wird das Gesicht verzerrt. */
const NEAREST = 0.75;
/** So nah darf niemand an der Blicklinie stehen, der nicht gemeint ist. */
const CLEAR_M = 0.42;
/** Winkel zur Blickrichtung des Sprechers, bei Großaufnahmen. Fast von vorn, aber nie genau. */
const CLOSE_ANGLES = [0.32, -0.32, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3];
const TWO_ANGLES = [1.1, -1.1, 0.8, -0.8, 1.45, -1.45, 0.45, -0.45];

const RAD = Math.PI / 180;
export const sceneFov = (aspect: number): number => FOV.tall + (FOV.wide - FOV.tall) * Math.min(Math.max((aspect - 0.6) / 0.9, 0), 1);

/** Abstand, aus dem `w` mal `h` Meter ins Bild passen. */
const farFor = ({ w, h }: { w: number; h: number }, fov: number, aspect: number): number => {
  const half = Math.tan((fov * RAD) / 2);
  return Math.max(h / 2 / half, w / 2 / (half * aspect));
};

/** Wie nah ein Kopf der Strecke zwischen Kamera und Ziel kommt, von oben gesehen. */
const nearLine = (head: Head, eye: Vec3, target: Vec3): number => {
  const [dx, dz] = [target.x - eye.x, target.z - eye.z];
  const share = Math.min(Math.max(((head.x - eye.x) * dx + (head.z - eye.z) * dz) / Math.max(dx * dx + dz * dz, 1e-6), 0), 1);
  return Math.hypot(head.x - eye.x - dx * share, head.z - eye.z - dz * share);
};

/** Steht zwischen Gesicht und Kamera etwas, etwa eine Zapfsäule? */
const isHidden = (face: Head, eye: Vec3, space: ViewSpace): boolean => {
  const [dx, dy, dz] = [eye.x - face.x, eye.y - face.y, eye.z - face.z];
  const far = Math.hypot(dx, dy, dz);
  return reach(face, { x: dx / far, y: dy / far, z: dz / far }, space) < far - 0.05;
};

/** Wie weit ein Gesicht aus dem Bild ragt: 0 ist sicher drin, ab 1 ist es am Rand angeschnitten. */
const offEdge = (face: Head, eye: Vec3, target: Vec3, halfWidth: number): number => {
  const turn = Math.atan2(face.x - eye.x, face.z - eye.z) - Math.atan2(target.x - eye.x, target.z - eye.z);
  const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
  return Math.max((off - halfWidth * 0.55) / (halfWidth * 0.3), 0);
};

interface Wish {
  target: Vec3;
  /** Richtung vom Ziel zur Kamera im Grundriss. */
  yaw: number;
  angles: readonly number[];
  far: number;
  fov: number;
  aspect: number;
  lift: number;
  /** Diese Köpfe müssen frei zu sehen sein, der erste ist der wichtigste. */
  faces: readonly Head[];
}

const best = ({ target, yaw, angles, far, fov, aspect, lift, faces }: Wish, others: readonly Head[], space: ViewSpace): View => {
  let pick: { view: View; worth: number } | null = null;
  // Gemessen wird auf Augenhöhe, sonst läge der Punkt zwischen zwei Leuten schon mal im Tresen.
  const from = { ...target, y: Math.max(target.y, Math.min(...faces.map(({ y }) => y)) - 0.02) };
  for (const [i, angle] of angles.entries()) {
    const dir = { x: Math.sin(yaw + angle), y: lift, z: Math.cos(yaw + angle) };
    const length = Math.hypot(dir.x, dir.y, dir.z);
    const step = { x: dir.x / length, y: dir.y / length, z: dir.z / length };
    const free = Math.max(Math.min(far, reach(from, step, space)), 0.3);
    const eye = { x: from.x + step.x * free, y: from.y + step.y * free, z: from.z + step.z * free };
    const blocked = faces.reduce((all, face, k) => all + others.reduce((sum, head) => sum + Math.max(CLEAR_M - nearLine(head, eye, face), 0) / CLEAR_M, 0) / (k + 1), 0);
    // Fehlt Abstand, wird das Bild weiter. Das geht, sieht aber nach Weitwinkel aus.
    const wider = 2 * Math.atan((Math.tan((fov * RAD) / 2) * far) / free) / RAD;
    const shown = Math.min(wider, 74);
    const half = Math.atan(Math.tan((shown * RAD) / 2) * aspect);
    const lost = faces.reduce((all, face, k) => all + ((isHidden(face, eye, space) ? 1 : 0) + offEdge(face, eye, target, half)) / (k + 1), 0);
    const worth = -(blocked + lost) * 3 - (far - free) / far * 2 - i * 0.05;
    if (!pick || worth > pick.worth) pick = { view: { eye, target, fov: shown }, worth };
  }
  return (pick as { view: View }).view;
};

/** Nur das Gesicht. `to` ist, wen er ansieht. */
export const closeOn = (speaker: Head, to: Head, others: readonly Head[], aspect: number, space: ViewSpace): View => {
  const fov = sceneFov(aspect);
  return best({
    target: { x: speaker.x, y: speaker.y - 0.1, z: speaker.z },
    yaw: Math.atan2(to.x - speaker.x, to.z - speaker.z),
    angles: CLOSE_ANGLES,
    far: Math.max(farFor(FRAME.close, fov, aspect), NEAREST),
    fov,
    aspect,
    lift: 0.02,
    faces: [speaker]
  }, [...others, to], space);
};

/** Beide im Bild, schräg von der Seite. */
export const twoShot = (a: Head, b: Head, others: readonly Head[], aspect: number, space: ViewSpace): View => {
  const fov = sceneFov(aspect);
  const apart = Math.hypot(a.x - b.x, a.z - b.z);
  return best({
    target: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 0.22, z: (a.z + b.z) / 2 },
    yaw: Math.atan2(b.x - a.x, b.z - a.z),
    angles: TWO_ANGLES,
    far: Math.max(farFor({ w: FRAME.two.w + apart * 0.85, h: FRAME.two.h }, fov, aspect), 1.4),
    fov,
    aspect,
    lift: 0.06,
    faces: [a, b]
  }, others, space);
};

/** Der feste Blick über alle. Hochkant rückt er etwas auf und wird weiter. */
export const wideView = ({ eye, target }: { eye: Vec3; target: Vec3 }, aspect: number): View => ({ eye, target, fov: Math.min(sceneFov(aspect) + (aspect < 1 ? 28 : 14), 74) });
