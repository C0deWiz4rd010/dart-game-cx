import type { Lean, PostureId } from './posture';
import type { Reach } from './reach';
import type { BandId } from '../rpg/road';
import type * as THREE from 'three';
import type { Handedness } from '../save/schema';

export const EXPRESSIONS = [
  'neutral', 'blink', 'focus', 'cheer', 'grin', 'angry', 'shocked', 'smile',
  'sad', 'smug', 'nervous', 'squint', 'wink', 'talkA', 'talkB', 'relief'
] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export const CLIP_IDS = [
  'idle', 'watch', 'walk', 'turn', 'stance', 'aim', 'throwCalm', 'throwHard', 'throwLob',
  'reload', 'good', 'c180', 'miss', 'bust', 'win', 'lose', 'intro',
  'capTip', 'airGuitar', 'bellyPat', 'flex', 'glasses', 'bow',
  'sit', 'sitSip', 'sitWave', 'hold', 'sip', 'wave', 'lean', 'leanNod', 'polish',
  'shake', 'clap', 'rub', 'toast', 'sitToast', 'towel', 'march', 'robot', 'zock'
] as const;
export type ClipId = (typeof CLIP_IDS)[number];
export type ThrowClip = 'throwCalm' | 'throwHard' | 'throwLob';

/** Reihenfolge der Farben in der Tabelle des Shaders. Muss zu SLOTS in tools/characters/figure.py passen. */
export const COLOUR_SLOTS = ['skin', 'shirt', 'vest', 'trousers', 'shoes', 'hair', 'trim', 'accent', 'metal', 'glass', 'white', 'dark', 'iris'] as const;
export type ColourSlot = (typeof COLOUR_SLOTS)[number];

/** Gezeichnete Gesichtszüge. Längen in Metern, Mitte des Gesichts ist der Ursprung. */
export interface FaceFeatures {
  eye: number[];
  iris: string;
  brow: { w: number; thick: number; y: number; color: string };
  mouthY: number;
  mouthW: number;
  lashes?: boolean;
  wrinkles?: boolean;
  eyeX?: number;
  lip?: string;
}

/** Bausteine des Avatars, Nummern wie im Spielstand. */
export interface AvatarParts {
  head: number;
  hair: number;
  outfit: number;
  accessory: number | null;
  logo: string | null;
  /** Sterne über dem Logo, einer je Fertigkeit mit Aufnäher. */
  stars?: number;
}

export interface FigureSpec {
  id: string;
  name: string;
  height: number;
  legScale: number;
  armScale: number;
  handScale: number;
  hand: Handedness;
  throwClip: ThrowClip;
  /** So viele Grad stehen die Arme vom Körper ab, damit sie bei breiten Figuren nicht im Bauch stecken. */
  armSpread: number;
  palette: Partial<Record<ColourSlot, string>>;
  features: FaceFeatures;
  /** Nur beim Avatar: Er entsteht aus einzelnen Dateien statt aus einer mit seiner Kennung. */
  parts?: AvatarParts;
  /** Angesteckte Orden auf der Brust. */
  medals?: readonly string[];
  /** Armband an der Wurfhand. */
  band?: BandId;
  /** Wie sie steht und geht. */
  posture?: PostureId;
}

/** Was sich an einer Figur ändern lässt, ohne sie neu zu laden. */
export type Dress = Pick<FigureSpec, 'palette' | 'band' | 'medals' | 'posture'>;

export interface PlayOptions {
  fadeMs?: number;
  timeScale?: number;
}

/** Was das Spiel von einer Figur braucht. Ersatz und fertiges Modell verhalten sich gleich. */
export interface CharacterView {
  readonly root: THREE.Object3D;
  readonly spec: FigureSpec;
  readonly isFallback: boolean;
  readonly expression: Expression;
  play(clip: ClipId, options?: PlayOptions): void;
  /** Tempo des laufenden Clips, etwa beim Gehen. */
  pace(timeScale: number): void;
  setExpression(expression: Expression, holdMs?: number): void;
  lookAt(point: THREE.Vector3 | null): void;
  /** Neigung des ganzen Körpers beim Anlaufen und in Kurven. */
  lean(lean: Lean): void;
  /** Greift mit einem Arm nach einem Punkt, `null` lässt los. Der übrige Körper folgt weiter dem Clip. */
  reach(reach: Reach | null, now?: boolean): void;
  /** Bewegt den Mund für diese Dauer. */
  talk(ms: number): void;
  /** Haltepunkt des Darts. +Z zeigt beim Zielen zur Scheibe. */
  readonly dartSocket: THREE.Object3D;
  /** Neue Farben, Armband, Orden und Haltung für dieselbe Figur. */
  dress(spec: Dress): void;
  update(dtMs: number): void;
  dispose(): void;
}
