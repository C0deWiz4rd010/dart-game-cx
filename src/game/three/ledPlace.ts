import type { Rect } from './cameraFit';

/** Oberkante der Punktanzeige über der Scheibe, gemessen am Durchmesser der Scheibe. */
const ABOVE = 0.55;
/** Rahmen und Aufhängung der flachen Anzeige. */
const FRAME_PX = 14;
const RATIO = 26 / 112;

export interface LedPlace {
  /** Am Gerät selbst, flach über der Scheibe oder quer am Handy in der Spalte links. */
  kind: 'raum' | 'tafel' | 'spalte';
  /** Bereich, der der Scheibe bleibt. */
  free: Rect;
  /** Breite der flachen Anzeige. */
  width: number;
  /** So weit reicht die flache Anzeige in den freien Bereich. */
  below: number;
}

/** Die Punktanzeige ist immer zu sehen: im Raum, wenn über der Scheibe Platz ist, sonst flach davor. */
export const ledPlace = (free: Rect, canvas: { w: number; h: number }, marginPx: number): LedPlace => {
  // Dieselbe Grenze wie im Stylesheet.
  if (canvas.w > canvas.h && canvas.h <= 560) return { kind: 'spalte', free, width: 0, below: 0 };
  const size = Math.min(free.w, free.h) - 2 * marginPx;
  const spare = (free.h - size) / 2;
  const shift = Math.max(size * ABOVE - spare, 0);
  if (shift <= spare) return { kind: 'raum', free: { ...free, y: free.y + 2 * shift, h: free.h - 2 * shift }, width: 0, below: 0 };
  const width = Math.round(Math.max(Math.min(free.w - 2 * marginPx, free.h * 0.75, 640), 0));
  const below = Math.round(width * RATIO) + FRAME_PX;
  return { kind: 'tafel', free: { ...free, y: free.y + below, h: free.h - below }, width, below };
};
