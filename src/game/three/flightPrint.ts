import * as THREE from 'three';
import type { DartForm } from '../darts/form';
import { brightness, printColours, type FlightPrint } from '../darts/print';
import { assetUrl } from './assets';

// Eigener Druck: Blender liefert je Muster Flächen und Licht als drei graue Bilder untereinander, die Farben kommen erst hier dazu.

const [W, H] = [512, 256];
const [LONG_MM, WIDE_MM] = [44, 20];
/** Wie `MASK_LIGHT` in tools/blender/dart.py. */
const LIGHT = 1.4;

const masks = new Map<string, Promise<Uint8ClampedArray | null>>();

const canvasOf = (width: number, height: number): CanvasRenderingContext2D | null => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  return canvas.getContext('2d', { willReadFrequently: true });
};

const readMask = async (motif: string): Promise<Uint8ClampedArray | null> => {
  try {
    const image = new Image();
    image.src = assetUrl(`dart/druck/${motif}.webp`);
    await image.decode();
    const pen = canvasOf(W, H * 3);
    pen?.drawImage(image, 0, 0);
    return pen?.getImageData(0, 0, W, H * 3).data ?? null;
  } catch {
    masks.delete(motif);
    return null;
  }
};

const maskOf = (motif: string): Promise<Uint8ClampedArray | null> => {
  const known = masks.get(motif) ?? readMask(motif);
  masks.set(motif, known);
  return known;
};

const LINEAR = Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const toSrgb = (x: number): number => 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.min(x, 1) ** (1 / 2.4) - 0.055);
const css = (rgb: readonly number[]): string => `rgb(${rgb.join(' ')})`;

/** Farbe je Bildpunkt aus den Anteilen, gemischt in linearem Licht. */
const colourIn = (mask: Uint8ClampedArray, print: FlightPrint): ImageData => {
  const { ground, main, accent } = printColours(print);
  const [g, m, a] = [ground, main, accent].map((rgb) => rgb.map((value) => LINEAR[value]));
  const picture = new ImageData(W, H);
  const panel = W * H * 4;
  for (let i = 0; i < panel; i += 4) {
    const first = mask[i] / 255;
    const second = mask[i + panel] / 255;
    const rest = Math.max(1 - first - second, 0);
    const light = (mask[i + 2 * panel] / 255) * LIGHT;
    for (let k = 0; k < 3; k += 1) picture.data[i + k] = toSrgb((g[k] * rest + m[k] * first + a[k] * second) * light);
    picture.data[i + 3] = 255;
  }
  return picture;
};

/** Saum entlang des Umrisses, wie ihn die gebackenen Flights haben. */
const drawRim = (pen: CanvasRenderingContext2D, { wing }: Pick<DartForm, 'wing'>, print: FlightPrint): void => {
  const { ground, accent } = printColours(print);
  pen.save();
  pen.scale(W / LONG_MM, H / WIDE_MM);
  pen.lineJoin = 'round';
  for (const [width, colour] of [[2, ground], [1.2, accent]] as const) {
    pen.beginPath();
    wing.forEach(([along, out], i) => pen[i === 0 ? 'moveTo' : 'lineTo'](along * 1000, WIDE_MM - out * 1000));
    pen.lineWidth = width;
    pen.strokeStyle = css(colour);
    pen.stroke();
  }
  pen.restore();
};

/** Buchstaben mitten auf dem Flügel. `up` ist die Zeile der Mitte in Bildpunkten. */
const drawLetters = (pen: CanvasRenderingContext2D, print: FlightPrint, along: number, up: number, widest: number): void => {
  const { ground, main } = printColours(print);
  const isDark = brightness(ground) < 0.5;
  pen.save();
  pen.translate((along * W) / LONG_MM, up);
  // Die Spitze zeigt auf der Bühne nach rechts, das Bild läuft vom Schaft weg. Gespiegelt liest es sich richtig herum.
  pen.scale(-W / LONG_MM, H / WIDE_MM);
  const size = Math.min(widest * 0.72, 10.5);
  pen.font = `700 ${size}px "Barlow Condensed", "Avenir Next Condensed", "Roboto Condensed", Bahnschrift, "Arial Narrow", system-ui, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  const most = 25;
  for (const [width, colour] of [[3.4, css(main)], [2.3, css(ground)]] as const) {
    pen.lineWidth = width;
    pen.strokeStyle = colour;
    pen.strokeText(print.text, 0, 0.4, most);
  }
  pen.fillStyle = isDark ? '#fff6de' : '#17181c';
  pen.fillText(print.text, 0, 0.4, most);
  pen.restore();
};

/**
 * Bild für beide Seiten der Flügel: oben die eine, unten gespiegelt die andere, an der Achse stoßen sie zusammen.
 * So lassen sich Buchstaben auf jeder Seite lesen.
 */
export const printTexture = async (print: FlightPrint, form: Pick<DartForm, 'wing'>): Promise<THREE.Texture | null> => {
  const mask = await maskOf(print.motif);
  const [side, both] = [canvasOf(W, H), canvasOf(W, H * 2)];
  if (!mask || !side || !both) return null;
  side.putImageData(colourIn(mask, print), 0, 0);
  drawRim(side, form, print);
  both.drawImage(side.canvas, 0, 0);
  both.setTransform(1, 0, 0, -1, 0, H * 2);
  both.drawImage(side.canvas, 0, 0);
  both.resetTransform();
  if (print.text) {
    const widest = Math.max(...form.wing.map(([, out]) => out)) * 1000;
    const middle = (widest * 0.52 * H) / WIDE_MM;
    drawLetters(both, print, 25.5, H - middle, widest);
    drawLetters(both, print, 25.5, H + middle, widest);
  }
  const texture = new THREE.CanvasTexture(both.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};
