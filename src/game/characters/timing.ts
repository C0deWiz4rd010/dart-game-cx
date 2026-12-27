import data from './clips.json';
import type { ClipId } from './types';

interface ClipInfo {
  frames: number;
  loop: boolean;
  release?: number;
  /** Weg der Referenzfigur mit einem Doppelschritt, in Metern. */
  stride?: number;
}

/** Bilder je Sekunde, mit denen die Clips gebaut sind. */
export const CLIP_FPS = data.fps;
export const CLIPS = data.clips as Record<ClipId, ClipInfo>;
const DEFAULT_RELEASE_MS = 500;

/** Schleifen enden mit einem zusätzlichen Bild, das dem ersten gleicht. */
export const clipMs = (id: ClipId, timeScale = 1): number => ((CLIPS[id].frames - (CLIPS[id].loop ? 0 : 1)) / data.fps) * (1000 / timeScale);

/** Augenblick des Loslassens. Der Matchablauf nutzt diese Zahl und wartet nie auf eine Animation. */
export const releaseMs = (id: ClipId, timeScale = 1): number => {
  const { release } = CLIPS[id];
  return release === undefined ? DEFAULT_RELEASE_MS : ((release / data.fps) * 1000) / timeScale;
};

/** Abspieltempo, bei dem die Schritte zu `speed` in m/s passen und kein Fuß rutscht. */
export const walkPace = (speed: number, legScale: number): number => (speed * clipMs('walk')) / 1000 / ((CLIPS.walk.stride ?? 1) * legScale);
