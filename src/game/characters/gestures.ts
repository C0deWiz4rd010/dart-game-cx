import type { ClipId } from './types';

/** Persönlicher Jubel je Gegner. Dieselbe Kennung steht im Laden hinter `geste:`. */
export const GESTURES = {
  heinz: 'capTip',
  mia: 'airGuitar',
  kalle: 'bellyPat',
  bruno: 'flex',
  selma: 'glasses',
  rex: 'bow'
} as const satisfies Record<string, ClipId>;

export const GESTURE_IDS = Object.keys(GESTURES) as (keyof typeof GESTURES)[];

/** Ohne eigenen Jubel, auch bei unbekannter Kennung, bleibt die Siegerfaust. */
export const winClip = (gesture: string | null | undefined): ClipId => GESTURES[GESTURE_IDS.find((id) => id === gesture) as keyof typeof GESTURES] ?? 'win';
