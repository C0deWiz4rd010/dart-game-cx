import type { EntranceId } from '../rpg/road';
import type { ClipId } from './types';

/** Persönlicher Jubel je Gegner. Dieselbe Kennung steht im Laden hinter `geste:`. */
export const GESTURES = {
  heinz: 'capTip',
  mia: 'airGuitar',
  kalle: 'bellyPat',
  bruno: 'flex',
  selma: 'glasses',
  rex: 'bow',
  lotte: 'robot'
} as const satisfies Record<string, ClipId>;

/** Auftritt der eigenen Figur. Länger als der des Gegners darf er nie dauern. */
export const ENTRANCE_CLIP: Record<EntranceId, ClipId> = { gruss: 'intro', spot: 'flex', neon: 'airGuitar', verbeugung: 'bow', konfetti: 'win' };

export const GESTURE_IDS = Object.keys(GESTURES) as (keyof typeof GESTURES)[];

/** Wer sich seinen Jubel abgeschaut hat. Ronny kann die Verbeugung von Rex auswendig. */
const BORROWED: Record<string, keyof typeof GESTURES> = { ronny: 'rex', uwe: 'kalle', joerg: 'bruno', gerda: 'selma', willi: 'heinz', enno: 'heinz', pia: 'mia', violetta: 'rex', buchhalter: 'selma' };

/** Ohne eigenen Jubel, auch bei unbekannter Kennung, bleibt die Siegerfaust. */
export const winClip = (gesture: string | null | undefined): ClipId => GESTURES[BORROWED[gesture ?? ''] ?? (GESTURE_IDS.find((id) => id === gesture) as keyof typeof GESTURES)] ?? 'win';
