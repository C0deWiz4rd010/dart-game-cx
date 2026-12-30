import { digits } from '../../i18n/lang';
import { SCREEN_H, SCREEN_W, type Dot } from '../../game/flow/dotScreen';
import { GLYPH_H, GLYPH_W, glyphOf, letters, textWidth } from '../../game/flow/pixelFont';

export const INK = {
  white: [255, 246, 224], gold: [255, 196, 48], amber: [255, 150, 30], pink: [255, 70, 150], red: [255, 50, 70], cyan: [60, 210, 255], blue: [60, 100, 255], mint: [70, 255, 170], violet: [170, 90, 255], dim: [96, 66, 20], grey: [120, 116, 140]
} as const satisfies Record<string, Dot>;
export const RAINBOW: readonly Dot[] = [INK.pink, INK.amber, INK.gold, INK.mint, INK.cyan, INK.violet];

/** Malwerkzeug der Leuchtanzeigen an den Spielgeräten, 112 × 26 Punkte. */
export class DotPainter {
  readonly pixels = new Uint8Array(SCREEN_W * SCREEN_H * 4);
  /** Zählt hoch, sobald neu gemalt wurde. */
  version = 0;

  protected wipe(): void {
    this.version += 1;
    this.pixels.fill(0);
  }

  dot(x: number, y: number, [r, g, b]: readonly number[] | Dot): void {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i < 0 || j < 0 || i >= SCREEN_W || j >= SCREEN_H) return;
    const at = (j * SCREEN_W + i) * 4;
    this.pixels[at] = r;
    this.pixels[at + 1] = g;
    this.pixels[at + 2] = b;
    this.pixels[at + 3] = 255;
  }

  disc(x: number, y: number, r: number, ink: readonly number[]): void {
    for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) if (i * i + j * j <= r * r + 0.6) this.dot(x + i, y + j, ink);
  }

  ring(x: number, y: number, r: number, ink: Dot, power = 1): void {
    const count = Math.ceil(r * 6);
    for (let i = 0; i < count; i += 1) this.dot(x + Math.cos((i / count) * 6.283) * r * 1.25, y + Math.sin((i / count) * 6.283) * r, ink.map((n) => n * power));
  }

  art(rows: readonly string[], x: number, y: number, inks: Record<string, Dot>): void {
    rows.forEach((row, j) => [...row].forEach((cell, i) => {
      if (inks[cell]) this.dot(x + i, y + j, inks[cell]);
    }));
  }

  text(text: string, x: number, y: number, ink: Dot, size = 1, align: 'left' | 'center' | 'right' = 'center'): void {
    let left = align === 'left' ? x : align === 'right' ? x - textWidth(text, size) + 1 : x - Math.floor(textWidth(text, size) / 2);
    for (const letter of letters(text)) {
      glyphOf(letter).forEach((row, j) => row.forEach((on, i) => {
        if (on) for (let k = 0; k < size * size; k += 1) this.dot(left + i * size + (k % size), y + j * size + Math.floor(k / size), ink);
      }));
      left += (GLYPH_W + 1) * size;
    }
  }

  /** Große Zahl in der Mitte. Die Tausenderpunkte brauchen wenig Platz, so passen auch Millionen. */
  number(value: number, y: number, ink: Dot): void {
    const text = digits(value);
    let x = Math.round((SCREEN_W - [...text].reduce((sum, c) => sum + (c === '.' ? 4 : 12), -2)) / 2);
    for (const c of text) {
      if (c === '.') {
        for (let k = 0; k < 4; k += 1) this.dot(x + (k % 2), y + GLYPH_H * 2 - 2 + (k >> 1), ink);
        x += 4;
      } else {
        this.text(c, x, y, ink, 2, 'left');
        x += 12;
      }
    }
  }
}

/** Kleines Feuerwerk, `age` in Millisekunden. */
export const sparkle = (d: DotPainter, x: number, y: number, age: number, ink: Dot): void => {
  const r = age / 45;
  if (r > 11) return;
  for (let i = 0; i < 10; i += 1) d.dot(x + Math.cos(i * 0.628) * r * 1.3, y + Math.sin(i * 0.628) * r + (r * r) / 40, r > 7 ? INK.dim : ink);
};
