import type { TargetId } from './places';

/** Ein Schild über einem Ziel: Bildpunkt seiner Unterkante und Entfernung zur Kamera. */
export interface Sign {
  id: TargetId;
  x: number;
  y: number;
  far: number;
  /** Was die Person gerade sagt, statt ihres Namens. */
  says?: string;
}

export interface SignSize {
  w: number;
  h: number;
}

const EDGE = 8;
const GAP = 4;

/** Legt die Schilder ins Bild. Überdecken sich zwei, bleibt das nähere. Was `first` heißt, geht allen vor, danach, wer gerade redet. */
export const layoutSigns = (signs: readonly Sign[], sizeOf: (sign: Sign) => SignSize, view: SignSize & { top: number }, first: TargetId | null = null): { id: TargetId; left: number; top: number }[] => {
  const placed: { id: TargetId; left: number; top: number; size: SignSize }[] = [];
  const order = [...signs].sort((a, b) => Number(b.id === first) - Number(a.id === first) || Number(b.says !== undefined) - Number(a.says !== undefined) || a.far - b.far);
  for (const sign of order) {
    const { id, x, y } = sign;
    const size = sizeOf(sign);
    if (x < 0 || x > view.w || y < 0 || y > view.h) continue;
    const left = Math.min(Math.max(x - size.w / 2, EDGE), view.w - size.w - EDGE);
    const top = Math.max(y - size.h, view.top);
    const covered = placed.some((other) => left < other.left + other.size.w + GAP && other.left < left + size.w + GAP && top < other.top + other.size.h + GAP && other.top < top + size.h + GAP);
    if (!covered) placed.push({ id, left, top, size });
  }
  return placed.map(({ id, left, top }) => ({ id, left, top }));
};
