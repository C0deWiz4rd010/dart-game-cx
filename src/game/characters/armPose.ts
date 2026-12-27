// Haltung des eigenen Arms als reine Rechnung. Längen in Metern im Raum der Armkamera, Zeiten in ms.

import type { StyleId } from '../rpg/style';
import type { ThrowClip } from './types';

/** Vom Abheben des Fingers bis der Dart die Hand verlässt. Das Ergebnis steht da längst fest. */
export const ARM_RELEASE_MS = 1000 / 15;

export type ArmGesture = 'cheer' | 'frust';
export type ArmState =
  | { kind: 'hidden' }
  | { kind: 'pick'; ms: number }
  | { kind: 'ready'; draw: number }
  | { kind: 'throw'; ms: number; draw: number }
  | { kind: ArmGesture; ms: number };

export interface ArmPose {
  /** Abstand der Hand vor der Kamera. */
  depth: number;
  /** Versatz neben der Linie zum Zielpunkt: rechts und nach oben. */
  right: number;
  up: number;
  /** Neigung des Darts gegen die Ziellinie, in Bogenmaß. Positiv zeigt die Spitze nach oben. */
  pitch: number;
  /** Fingerhaltung: Anteile der Grundformen aus `grips.json`. */
  pinch: number;
  open: number;
  fist: number;
  /** Drehung der Hand um die Senkrechte, nur für Handzeichen. */
  yaw?: number;
}

const READY: ArmPose = { depth: 0.47, right: 0.042, up: -0.128, pitch: 0.06, pinch: 1, open: 0, fist: 0 };
const DRAWN: ArmPose = { depth: 0.37, right: 0.05, up: -0.118, pitch: 0.16, pinch: 1, open: 0, fist: 0 };
const RELEASE: ArmPose = { depth: 0.47, right: 0.04, up: -0.122, pitch: 0.03, pinch: 1, open: 0, fist: 0 };
const FOLLOW: ArmPose = { depth: 0.58, right: 0.045, up: -0.165, pitch: -0.75, pinch: 0, open: 1, fist: 0 };
const LOW: ArmPose = { depth: 0.44, right: 0.12, up: -0.55, pitch: -0.5, pinch: 0.3, open: 0, fist: 0 };
const CHEER: ArmPose = { depth: 0.5, right: 0.02, up: -0.15, pitch: 1.2, pinch: 0, open: 0, fist: 1 };
/** Für Handzeichen steht die Hand aufrecht, sonst zeigten die Finger zur Seite. */
export const SIGN_POSE: ArmPose = { ...CHEER, right: 0.035, up: -0.175, pitch: 0.15 };
const FRUST: ArmPose = { depth: 0.5, right: 0.03, up: -0.17, pitch: 0.5, pinch: 0, open: 1, fist: 0 };

/** Haltung der Wurfhand. Der Punkt des Loslassens ist für alle gleich, sonst flöge der Dart bei jedem Stil anders los. */
export interface ArmManner {
  ready: ArmPose;
  drawn: ArmPose;
  follow: ArmPose;
  followMs: number;
  /** Lage der Hand beim Jubeln, sonst die Faust. */
  cheer?: ArmPose;
}
export const PLAIN_MANNER: ArmManner = { ready: READY, drawn: DRAWN, follow: FOLLOW, followMs: 210 };

export const MANNERS: Record<StyleId, ArmManner> = {
  /** Eng am Körper, wenig Ausholen, die Hand sinkt langsam nach. */
  ruhepol: { ready: { ...READY, depth: 0.45, pitch: 0.03 }, drawn: { ...DRAWN, depth: 0.39, pitch: 0.08 }, follow: { ...FOLLOW, depth: 0.55, up: -0.15, pitch: -0.45 }, followMs: 320 },
  /** Weit nach hinten und mit Schwung durch. */
  kracher: { ready: { ...READY, depth: 0.48, right: 0.05, pitch: 0.1 }, drawn: { ...DRAWN, depth: 0.33, right: 0.06, pitch: 0.24 }, follow: { ...FOLLOW, depth: 0.65, up: -0.2, pitch: -1.05 }, followMs: 150 },
  /** Hoher Bogen, die Spitze zeigt nach oben. */
  rechner: { ready: { ...READY, pitch: 0.2, up: -0.135 }, drawn: { ...DRAWN, depth: 0.38, pitch: 0.36, up: -0.128 }, follow: { ...FOLLOW, depth: 0.55, up: -0.12, pitch: -0.2 }, followMs: 260 },
  /** Locker seitlich, danach bleibt die offene Hand kurz stehen, als gäbe es schon Applaus. */
  showman: { ready: { ...READY, right: 0.066, pitch: 0.12 }, drawn: { ...DRAWN, right: 0.072, pitch: 0.2 }, follow: { ...FOLLOW, depth: 0.54, right: 0.07, up: -0.12, pitch: 0.3 }, followMs: 230 }
};

/** Derselbe Stil von außen, wenn die eigene Figur in der Wiederholung wirft. */
export const STYLE_CLIP: Record<StyleId, ThrowClip> = { ruhepol: 'throwCalm', kracher: 'throwHard', rechner: 'throwLob', showman: 'throwLob' };

export const PICK_MS = 340;
const LOWER_MS = 420;
const GESTURE_MS: Record<ArmGesture, number> = { cheer: 1100, frust: 900 };

const clamp01 = (x: number): number => Math.min(Math.max(x, 0), 1);
const smooth = (x: number): number => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const easeOut = (x: number): number => 1 - (1 - clamp01(x)) ** 3;

export const mixPose = (a: ArmPose, b: ArmPose, t: number): ArmPose => {
  const mix = (k: Exclude<keyof ArmPose, 'yaw'>): number => a[k] + (b[k] - a[k]) * t;
  return { depth: mix('depth'), right: mix('right'), up: mix('up'), pitch: mix('pitch'), pinch: mix('pinch'), open: mix('open'), fist: mix('fist'), ...((a.yaw || b.yaw) && { yaw: (a.yaw ?? 0) + ((b.yaw ?? 0) - (a.yaw ?? 0)) * t }) };
};

const drawn = ({ ready, drawn: back }: ArmManner, draw: number): ArmPose => mixPose(ready, back, smooth(draw));

const wave = (from: ArmPose, top: ArmPose, ms: number, total: number, shake: number): ArmPose => {
  const rise = easeOut(ms / (total * 0.22));
  const fall = smooth((ms - total * 0.68) / (total * 0.32));
  const pose = mixPose(mixPose(from, top, rise), LOW, fall);
  const k = rise * (1 - fall);
  return { ...pose, up: pose.up + Math.sin(ms / 62) * shake * k, pitch: pose.pitch + Math.sin(ms / 62) * shake * 4 * k };
};

/** Lage der Hand zu jedem Zeitpunkt. Am Ende einer Bewegung bleibt sie stehen. */
export const armPose = (state: ArmState, manner: ArmManner = PLAIN_MANNER): ArmPose => {
  switch (state.kind) {
    case 'hidden':
      return LOW;
    case 'pick':
      return mixPose(LOW, manner.ready, easeOut(state.ms / PICK_MS));
    case 'ready':
      return drawn(manner, state.draw);
    case 'throw': {
      const from = drawn(manner, state.draw);
      // Der Arm beschleunigt bis zum Loslassen, sonst wirkt der Wurf geschoben.
      if (state.ms <= ARM_RELEASE_MS) return mixPose(from, RELEASE, clamp01(state.ms / ARM_RELEASE_MS) ** 1.7);
      const after = state.ms - ARM_RELEASE_MS;
      const follow = mixPose(RELEASE, manner.follow, easeOut(after / manner.followMs));
      // Die Finger gehen schneller auf, als die Hand ausschwingt.
      const opened = easeOut(after / 45);
      return mixPose({ ...follow, pinch: 1 - opened, open: opened }, LOW, smooth((after - manner.followMs - 60) / LOWER_MS));
    }
    case 'cheer':
      return wave(LOW, manner.cheer ?? CHEER, state.ms, GESTURE_MS.cheer, 0.016);
    case 'frust':
      return wave(LOW, FRUST, state.ms, GESTURE_MS.frust, 0.007);
  }
};

export const gestureDone = (state: ArmState): boolean => (state.kind === 'cheer' || state.kind === 'frust') && state.ms >= GESTURE_MS[state.kind];
export const holdsDart = (state: ArmState): boolean =>
  state.kind === 'pick' || state.kind === 'ready' || (state.kind === 'throw' && state.ms < ARM_RELEASE_MS);
