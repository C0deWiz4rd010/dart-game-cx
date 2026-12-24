import { EXPRESSIONS, type Expression, type FaceFeatures } from './types';

/** 4 × 4 Felder, ein Ausdruck je Feld. Die Gesichtsfläche des Modells ist 24 cm breit. */
export const ATLAS_CELLS = 4;
const FACE_METRES = 0.24;
const EYE_X = 0.05;
const EYE_Y = 0.017;
const INK = '#2a1a16';

interface Eye {
  /** 0 = zu, 1 = offen */
  open: number;
  /** Unteres Lid hebt sich beim Lachen. */
  low?: number;
}

export interface Look {
  left: Eye;
  right: Eye;
  /** Höhe der Brauen in mm und Neigung: positiv = innen tiefer (wütend). */
  brow: [lift: number, tilt: number];
  browRight?: [lift: number, tilt: number];
  pupil?: { x?: number; y?: number; size?: number };
  /** Mund: Lächeln −1..1, Öffnung 0..1, Breite relativ. */
  mouth: { smile: number; open?: number; wide?: number; teeth?: boolean; tongue?: boolean; skew?: number; wavy?: boolean };
  sweat?: boolean;
}

const eyes = (open: number, low = 0): Pick<Look, 'left' | 'right'> => ({ left: { open, low }, right: { open, low } });

export const LOOKS: Record<Expression, Look> = {
  neutral: { ...eyes(0.82), brow: [0, 0], mouth: { smile: 0.12 } },
  blink: { ...eyes(0), brow: [-1, 0], mouth: { smile: 0.12 } },
  focus: { ...eyes(0.5, 0.25), brow: [-5, 0.22], pupil: { size: 0.9 }, mouth: { smile: -0.05, wide: 0.7 } },
  cheer: { ...eyes(1, 0.1), brow: [9, -0.08], mouth: { smile: 1, open: 1, wide: 1.2, teeth: true, tongue: true } },
  grin: { ...eyes(0.72, 0.35), brow: [4, 0], mouth: { smile: 0.95, open: 0.45, wide: 1.25, teeth: true } },
  angry: { ...eyes(0.68, 0.15), brow: [-7, 0.5], pupil: { size: 0.82 }, mouth: { smile: -0.75, open: 0.4, wide: 1.05, teeth: true } },
  shocked: { ...eyes(1.18), brow: [13, -0.2], pupil: { size: 0.62 }, mouth: { smile: -0.1, open: 1.05, wide: 0.55 } },
  smile: { ...eyes(0.8, 0.25), brow: [3, -0.05], mouth: { smile: 0.8, wide: 1.1 } },
  sad: { ...eyes(0.62), brow: [2, -0.5], pupil: { y: -0.25 }, mouth: { smile: -0.7, wide: 0.85 } },
  smug: { left: { open: 0.5, low: 0.15 }, right: { open: 0.62, low: 0.15 }, brow: [-3, 0.1], browRight: [8, -0.05], mouth: { smile: 0.55, wide: 0.95, skew: 0.5 } },
  nervous: { ...eyes(1.02), brow: [6, -0.42], pupil: { x: 0.25, size: 0.75 }, mouth: { smile: -0.15, wide: 0.95, wavy: true }, sweat: true },
  squint: { ...eyes(0.3, 0.3), brow: [-4, 0.15], mouth: { smile: -0.2, wide: 0.8, skew: -0.3 } },
  wink: { left: { open: 0, low: 0.2 }, right: { open: 0.9 }, brow: [-1, 0.05], browRight: [7, -0.05], mouth: { smile: 0.85, open: 0.25, wide: 1.05, teeth: true, skew: 0.35 } },
  talkA: { ...eyes(0.82), brow: [2, 0], mouth: { smile: 0.15, open: 0.42, wide: 0.85, teeth: true } },
  talkB: { ...eyes(0.82), brow: [4, 0], mouth: { smile: 0.05, open: 0.75, wide: 0.62, tongue: true } },
  relief: { ...eyes(0.12, 0.1), brow: [6, -0.25], mouth: { smile: 0.4, open: 0.3, wide: 0.6 } }
};

type Ctx = CanvasRenderingContext2D;

const drawEye = (ctx: Ctx, side: -1 | 1, eye: Eye, look: Look, f: FaceFeatures, px: number): void => {
  const [rx, ry] = [f.eye[0] * px, f.eye[1] * px];
  const cx = side * EYE_X * px;
  const cy = -EYE_Y * px;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  if (eye.open <= 0.05) {
    // Geschlossen: ein weicher Bogen.
    ctx.lineWidth = px * 0.0042;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.05, -ry * 0.05);
    ctx.quadraticCurveTo(0, ry * (eye.low ? -0.6 : 0.55), rx * 1.05, -ry * 0.05);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const top = -ry * Math.min(eye.open, 1.2) * 1.28;
  const bottom = ry * (1.2 - (eye.low ?? 0) * 1.3);
  const outline = (): void => {
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.bezierCurveTo(-rx * 0.85, top, rx * 0.85, top, rx, 0);
    ctx.bezierCurveTo(rx * 0.8, bottom, -rx * 0.8, bottom, -rx, 0);
    ctx.closePath();
  };
  outline();
  ctx.fillStyle = '#fbf8f1';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const size = Math.min(rx, ry) * 0.72 * (look.pupil?.size ?? 1);
  const ix = (look.pupil?.x ?? 0) * rx - side * rx * 0.08;
  const iy = -(look.pupil?.y ?? 0) * ry;
  const iris = ctx.createRadialGradient(ix, iy + size * 0.4, size * 0.1, ix, iy, size);
  iris.addColorStop(0, lighten(f.iris, 0.45));
  iris.addColorStop(1, f.iris);
  ctx.fillStyle = iris;
  circle(ctx, ix, iy, size);
  ctx.fillStyle = '#140d0b';
  circle(ctx, ix, iy, size * 0.55);
  ctx.fillStyle = '#ffffff';
  circle(ctx, ix - size * 0.32, iy - size * 0.38, size * 0.27);
  // Schatten des Oberlids
  ctx.fillStyle = 'rgba(60,35,30,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, top * 0.95, rx * 1.1, ry * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = px * 0.0024;
  ctx.strokeStyle = 'rgba(60,32,26,0.6)';
  outline();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = px * (f.lashes ? 0.0056 : 0.0044);
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.bezierCurveTo(-rx * 0.85, top, rx * 0.85, top, rx, 0);
  if (f.lashes) {
    ctx.moveTo(side * rx, 0);
    ctx.lineTo(side * rx * 1.34, -ry * 0.42);
    ctx.moveTo(side * rx * 0.86, top * 0.45);
    ctx.lineTo(side * rx * 1.16, top * 0.45 - ry * 0.36);
  }
  ctx.stroke();
  ctx.restore();
};

const drawBrow = (ctx: Ctx, side: -1 | 1, [lift, tilt]: [number, number], f: FaceFeatures, px: number): void => {
  const { w, thick, y, color } = f.brow;
  ctx.save();
  ctx.translate(side * EYE_X * px, -(y + lift * 0.001) * px);
  ctx.scale(side, 1);
  // Nach dem Spiegeln liegt innen immer bei negativem x.
  ctx.rotate(-tilt * 0.75);
  const half = (w * px) / 2;
  const t = thick * px;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-half, t * 0.45);
  ctx.quadraticCurveTo(-half * 1.08, -t * 0.45, -half * 0.7, -t * 0.62);
  ctx.quadraticCurveTo(half * 0.35, -t * 1.05, half, t * 0.35);
  ctx.quadraticCurveTo(half * 0.2, -t * 0.02, -half, t * 0.45);
  ctx.fill();
  ctx.restore();
};

const drawMouth = (ctx: Ctx, look: Look, f: FaceFeatures, px: number): void => {
  const m = look.mouth;
  const half = (f.mouthW * px * (m.wide ?? 1)) / 2;
  const curve = m.smile * half * 0.62;
  const skew = (m.skew ?? 0) * half * 0.35;
  ctx.save();
  ctx.translate(skew * 0.4, -f.mouthY * px);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = f.lip ?? '#6d2b22';
  ctx.lineWidth = px * 0.0042;
  const [ly, ry] = [-curve * 0.55 + skew * 0.3, -curve * 0.55 - skew * 0.55];
  if (m.open) {
    const depth = m.open * half * 1.05;
    ctx.beginPath();
    ctx.moveTo(-half, ly);
    ctx.quadraticCurveTo(0, curve * 0.75 - depth * 0.25, half, ry);
    ctx.bezierCurveTo(half * 0.85, curve * 0.6 + depth, -half * 0.85, curve * 0.6 + depth, -half, ly);
    ctx.closePath();
    ctx.fillStyle = '#4a1218';
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (m.tongue) {
      ctx.fillStyle = '#d9655f';
      ctx.beginPath();
      ctx.ellipse(0, curve * 0.6 + depth * 0.85, half * 0.55, depth * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (m.teeth) {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.moveTo(-half, ly - 2);
      ctx.quadraticCurveTo(0, curve * 0.75 - depth * 0.25 - 2, half, ry - 2);
      ctx.lineTo(half, ry + depth * 0.18);
      ctx.quadraticCurveTo(0, curve * 0.75 + depth * 0.22, -half, ly + depth * 0.18);
      ctx.fill();
    }
    ctx.restore();
    ctx.stroke();
  } else if (m.wavy) {
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    for (let i = 1; i <= 24; i += 1) ctx.lineTo(-half + (half * i) / 12, Math.sin(i * 0.9) * px * 0.0035);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-half, ly);
    ctx.quadraticCurveTo(0, curve, half, ry);
    ctx.stroke();
    // Mundwinkel
    ctx.lineWidth *= 0.8;
    ctx.beginPath();
    ctx.moveTo(-half - px * 0.002, ly - px * 0.002);
    ctx.lineTo(-half + px * 0.002, ly + px * 0.003);
    ctx.moveTo(half + px * 0.002, ry - px * 0.002);
    ctx.lineTo(half - px * 0.002, ry + px * 0.003);
    ctx.stroke();
  }
  ctx.restore();
};

const circle = (ctx: Ctx, x: number, y: number, r: number): void => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const lighten = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - k) + 255 * k)).join(',')})`;
};

/** Zeichnet einen Ausdruck um den Ursprung. `px` = Bildpunkte je Meter. */
export const drawFace = (ctx: Ctx, expression: Expression, f: FaceFeatures, px: number, mouthOnly = false): void => {
  const look = LOOKS[expression];
  if (mouthOnly) {
    drawMouth(ctx, look, f, px);
    return;
  }
  if (f.wrinkles) {
    ctx.strokeStyle = 'rgba(120,70,55,0.5)';
    ctx.lineWidth = px * 0.0022;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * 0.079 * px, -0.026 * px);
      ctx.lineTo(side * 0.091 * px, -0.032 * px);
      ctx.moveTo(side * 0.079 * px, -0.016 * px);
      ctx.lineTo(side * 0.092 * px, -0.014 * px);
      ctx.moveTo(side * 0.032 * px, 0.04 * px);
      ctx.quadraticCurveTo(side * 0.047 * px, 0.053 * px, side * 0.045 * px, 0.074 * px);
    }
    ctx.stroke();
  }
  drawMouth(ctx, look, f, px);
  drawEye(ctx, -1, look.left, look, f, px);
  drawEye(ctx, 1, look.right, look, f, px);
  drawBrow(ctx, -1, look.brow, f, px);
  drawBrow(ctx, 1, look.browRight ?? look.brow, f, px);
  if (look.sweat) {
    ctx.fillStyle = '#8fd3ff';
    ctx.beginPath();
    ctx.moveTo(0.088 * px, -0.07 * px);
    ctx.quadraticCurveTo(0.099 * px, -0.05 * px, 0.088 * px, -0.045 * px);
    ctx.quadraticCurveTo(0.077 * px, -0.05 * px, 0.088 * px, -0.07 * px);
    ctx.fill();
  }
};

/** Alle 16 Ausdrücke auf einer durchsichtigen Fläche. Gebaute Köpfe haben eigene Augen und brauchen nur den Mund. */
export const paintFaceAtlas = (features: FaceFeatures, mouthOnly: boolean, size = 1024): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d') as Ctx;
  const cell = size / ATLAS_CELLS;
  EXPRESSIONS.forEach((expression, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect((i % ATLAS_CELLS) * cell, Math.floor(i / ATLAS_CELLS) * cell, cell, cell);
    ctx.clip();
    ctx.translate(((i % ATLAS_CELLS) + 0.5) * cell, (Math.floor(i / ATLAS_CELLS) + 0.5) * cell);
    drawFace(ctx, expression, features, cell / FACE_METRES, mouthOnly);
    ctx.restore();
  });
  return canvas;
};
