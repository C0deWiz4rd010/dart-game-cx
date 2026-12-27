import { GLYPH_H, GLYPH_W, glyphOf, letters, textWidth } from '../../game/flow/pixelFont';

/** Farben der Bildschirmautomaten, je ein Buchstabe in den Sprites. */
const INK = {
  k: '#0b0a1c', K: '#1a1838', w: '#ffffff', u: '#fff1c9', l: '#b9c4dc', g: '#5c6788', G: '#343c5c', r: '#ff3b4e', R: '#a01c3a', o: '#ff9a2e', y: '#ffe14d', n: '#4be06b', N: '#1c8a4c',
  c: '#35d6ff', b: '#2f6bff', B: '#1d2c8f', v: '#a24bff', V: '#5a2494', p: '#ff5fc4', P: '#b02a84', s: '#f2b98a', S: '#b9774e', h: '#8a4b22', H: '#4f2a14'
} as const;
export type Ink = keyof typeof INK;
export const colourOf = (ink: Ink | string): string => INK[ink as Ink] ?? ink;

/** Ein Sprite aus Zeilen, ein Buchstabe je Punkt, `.` ist leer. */
export interface Art {
  readonly rows: readonly string[];
  readonly w: number;
  readonly h: number;
}
export const art = (rows: string): Art => {
  const list = rows.trim().split(/\s+/);
  return { rows: list, w: list[0].length, h: list.length };
};
/** Nur die linke Hälfte mit der Mittelspalte, rechts wird gespiegelt. */
export const twin = (rows: string): Art => art(rows.trim().split(/\s+/).map((row) => row + [...row.slice(0, -1)].reverse().join('')).join(' '));

const canvasOf = (w: number, h: number, draw: (ink: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ink = canvas.getContext('2d');
  if (ink) draw(ink);
  return canvas;
};

/** Reihenfolge für weiche Übergänge aus zwei Farben. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export interface TextLook {
  size?: number;
  align?: 'left' | 'center' | 'right';
  /** Dunkler Schatten einen Punkt tiefer. */
  shadow?: boolean;
}

/** Malt auf die kleine Fläche eines Automaten. Alles liegt auf ganzen Punkten. */
export class Pen {
  private readonly made = new Map<Art, Partial<Record<'plain' | 'flip' | 'white', HTMLCanvasElement>>>();
  private readonly glyphs = new Map<string, HTMLCanvasElement>();
  private readonly plates = new Map<string, HTMLCanvasElement>();

  constructor(readonly ink: CanvasRenderingContext2D, readonly w: number, readonly h: number) {}

  rect(x: number, y: number, w: number, h: number, ink: Ink | string): void {
    this.ink.fillStyle = colourOf(ink);
    this.ink.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** Mitte des Sprites. `white`: kurz nach einem Treffer. */
  sprite(one: Art, x: number, y: number, look: 'plain' | 'flip' | 'white' = 'plain'): void {
    const made = this.made.get(one) ?? {};
    this.made.set(one, made);
    const image = (made[look] ??= canvasOf(one.w, one.h, (ink) => one.rows.forEach((row, j) => [...row].forEach((cell, i) => {
      if (cell === '.') return;
      ink.fillStyle = look === 'white' ? '#ffffff' : colourOf(cell);
      ink.fillRect(look === 'flip' ? one.w - 1 - i : i, j, 1, 1);
    }))));
    this.ink.drawImage(image, Math.round(x - one.w / 2), Math.round(y - one.h / 2));
  }

  /** Ellipse aus ganzen Zeilen. */
  disc(x: number, y: number, rx: number, ry: number, ink: Ink | string): void {
    this.ink.fillStyle = colourOf(ink);
    const [cx, cy] = [Math.round(x), Math.round(y)];
    for (let j = -Math.floor(ry); j <= ry; j += 1) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.35)) ** 2)));
      this.ink.fillRect(cx - half, cy + j, half * 2 + 1, 1);
    }
  }

  /** Arm, Bein oder Tentakel mit runden Enden. */
  limb(x0: number, y0: number, x1: number, y1: number, r: number, ink: Ink | string): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(r * 0.6, 1)));
    for (let i = 0; i <= steps; i += 1) this.disc(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, r, r, ink);
  }

  text(text: string, x: number, y: number, ink: Ink | string, { size = 1, align = 'left', shadow = false }: TextLook = {}): void {
    if (shadow) this.text(text, x, y + size, 'k', { size, align });
    let at = Math.round(align === 'left' ? x : align === 'center' ? x - textWidth(text, size) / 2 : x - textWidth(text, size));
    for (const char of letters(text)) {
      const key = `${char}${size}${ink}`;
      let image = this.glyphs.get(key);
      if (!image) {
        image = canvasOf(GLYPH_W * size, GLYPH_H * size, (pen) => {
          pen.fillStyle = colourOf(ink);
          glyphOf(char).forEach((row, j) => row.forEach((dot, i) => dot && pen.fillRect(i * size, j * size, size, size)));
        });
        this.glyphs.set(key, image);
      }
      this.ink.drawImage(image, at, Math.round(y));
      at += (GLYPH_W + 1) * size;
    }
  }

  /** Ein Hintergrund, der nur einmal gemalt wird. */
  plate(key: string, draw: (pen: Pen) => void, w = this.w, h = this.h): HTMLCanvasElement {
    const known = this.plates.get(key);
    if (known) return known;
    const canvas = canvasOf(w, h, (ink) => draw(new Pen(ink, w, h)));
    this.plates.set(key, canvas);
    return canvas;
  }

  /** Gerasterter Verlauf: `level` 0..1 je Punkt wählt zwischen den Farben. */
  dither(colours: readonly (Ink | string)[], level: (x: number, y: number) => number): void {
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const at = Math.min(Math.max(level(x, y), 0), 0.999) * (colours.length - 1);
        const up = at % 1 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0;
        this.rect(x, y, 1, 1, colours[Math.floor(at) + up]);
      }
    }
  }

  /** Dunkelt alles ab, außer einem weichen Lichtkreis. */
  spot(x: number, y: number, near: number, far: number, dark: number): void {
    const fade = this.ink.createRadialGradient(x, y, near, x, y, far);
    fade.addColorStop(0, 'rgba(6,6,24,0)');
    fade.addColorStop(1, `rgba(6,6,24,${dark})`);
    this.ink.fillStyle = fade;
    this.ink.fillRect(0, 0, this.w, this.h);
  }
}
