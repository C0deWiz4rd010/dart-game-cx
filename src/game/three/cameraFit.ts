import type { Vec3 } from '../throw/flightPath';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FitInput {
  canvasW: number;
  canvasH: number;
  /** Bereich, den die Anzeige frei lässt, in CSS-Pixeln der Leinwand. */
  free: Rect;
  marginPx: number;
  tangents: { kx: number; ky: number };
  zoom?: number;
  /** Bildpunkt, der beim Zoomen stehen bleibt. */
  anchorPx?: { x: number; y: number };
}

export interface FitResult {
  fovDeg: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  centreX: number;
  centreY: number;
}

/** Größte Neigung von der Blickachse zum Rand eines Kreises in der Ebene z = target.z. */
export const rimTangents = (eye: Vec3, target: Vec3, radius: number): { kx: number; ky: number } => {
  const forward = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z };
  const length = Math.hypot(forward.x, forward.y, forward.z);
  const f = { x: forward.x / length, y: forward.y / length, z: forward.z / length };
  const flat = Math.hypot(f.x, f.z);
  const right = { x: -f.z / flat, y: 0, z: f.x / flat };
  const up = { x: right.y * f.z - right.z * f.y, y: right.z * f.x - right.x * f.z, z: right.x * f.y - right.y * f.x };
  let kx = 0;
  let ky = 0;
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const p = { x: target.x + Math.cos(a) * radius - eye.x, y: target.y + Math.sin(a) * radius - eye.y, z: target.z - eye.z };
    const depth = p.x * f.x + p.y * f.y + p.z * f.z;
    kx = Math.max(kx, Math.abs((p.x * right.x + p.y * right.y + p.z * right.z) / depth));
    ky = Math.max(ky, Math.abs((p.x * up.x + p.y * up.y + p.z * up.z) / depth));
  }
  return { kx, ky };
};

/** Berechnet Bildwinkel und Verschiebung, damit der Kreis genau in den freien Bereich passt. */
export const fitCamera = ({ canvasW, canvasH, free, marginPx, tangents, zoom = 1, anchorPx }: FitInput): FitResult | null => {
  const w = free.w - 2 * marginPx;
  const h = free.h - 2 * marginPx;
  if (w <= 0 || h <= 0 || canvasW <= 0 || canvasH <= 0) return null;

  const t = Math.max((tangents.ky * canvasH) / h, (tangents.kx * canvasH) / w);
  let centreX = free.x + free.w / 2;
  let centreY = free.y + free.h / 2;
  if (anchorPx) {
    centreX = anchorPx.x - (anchorPx.x - centreX) * zoom;
    centreY = anchorPx.y - (anchorPx.y - centreY) * zoom;
  }
  return {
    fovDeg: (2 * Math.atan(t) * 180) / Math.PI,
    zoom,
    offsetX: canvasW / 2 - centreX,
    offsetY: canvasH / 2 - centreY,
    centreX,
    centreY
  };
};
