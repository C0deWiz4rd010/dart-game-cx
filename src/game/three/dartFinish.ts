import * as THREE from 'three';
import { BODY_U } from '../darts/form';
import { INKS } from '../darts/print';
import type { SetLook } from '../rpg/gear';
import type { FinishId } from '../rpg/state';

/** Farbverlauf über die Länge des Barrels. Die Struktur darunter bleibt sichtbar. */
interface Tone {
  stops: readonly (readonly [number, string])[];
  cover: number;
  shine: string;
  /** Rauheit und Metall, wenn es kein blankes Metall mehr ist. */
  surface?: readonly [rough: number, metal: number];
}

const TONES: Record<FinishId, Tone> = {
  gold: { stops: [[0, '#f6cf63'], [0.5, '#ffe9a0'], [1, '#d99a2b']], cover: 0.62, shine: '#6b4a10' },
  schwarzchrom: { stops: [[0, '#20242c'], [0.45, '#596273'], [0.6, '#2a303b'], [1, '#14171d']], cover: 0.72, shine: '#1a2230' },
  anlauf: { stops: [[0, '#e8b64c'], [0.25, '#c8553d'], [0.45, '#8a3aa8'], [0.68, '#2f66d8'], [1, '#48c6d9']], cover: 0.66, shine: '#2a1c3a' },
  kupfer: { stops: [[0, '#c96f42'], [0.35, '#f0a77c'], [0.6, '#d27a4c'], [0.85, '#a9562f'], [1, '#5f9c86']], cover: 0.74, shine: '#5a2a12' },
  perlmutt: { stops: [[0, '#f7e3ee'], [0.18, '#d9ecf7'], [0.36, '#f9f1dc'], [0.54, '#dff3e8'], [0.72, '#ecdcf6'], [0.88, '#fbeadf'], [1, '#dcebf8']], cover: 0.84, shine: '#6d6a72', surface: [0.16, 0.25] },
  holz: { stops: [[0, '#7a4522'], [0.3, '#9c5f30'], [0.62, '#87502a'], [1, '#6d3c1c']], cover: 0.93, shine: '#000000', surface: [0.46, 0] },
  lack: { stops: [], cover: 0.86, shine: '#000000', surface: [0.14, 0.05] }
};

/** Auf dunklem Grund ist die Gravur hell. */
const DARK: readonly (FinishId | null)[] = ['schwarzchrom', 'anlauf', 'holz'];

/** Maserung längs des Barrels, immer dieselbe. */
const drawGrain = (pen: CanvasRenderingContext2D, from: number, to: number, height: number): void => {
  let seed = 7;
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i += 1) {
    const y = next() * height;
    const bow = (next() - 0.5) * height * 0.07;
    pen.strokeStyle = next() < 0.7 ? `rgba(46, 20, 6, ${0.16 + next() * 0.34})` : `rgba(226, 164, 100, ${0.12 + next() * 0.2})`;
    pen.lineWidth = 0.6 + next() * 2.2;
    pen.beginPath();
    pen.moveTo(from, y);
    pen.bezierCurveTo(from + (to - from) * 0.3, y + bow, from + (to - from) * 0.65, y - bow, to, y + bow * 0.5);
    pen.stroke();
  }
};

/** Schräge Schlieren, die beim Drehen wandern. */
const drawPearl = (pen: CanvasRenderingContext2D, from: number, to: number, height: number): void => {
  const hues = ['255, 196, 226', '186, 226, 255', '208, 255, 228', '226, 204, 255'];
  for (let i = 0; i < 26; i += 1) {
    const x = from + ((to - from) * i) / 26;
    pen.fillStyle = `rgba(${hues[i % hues.length]}, 0.3)`;
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.bezierCurveTo(x + 34, height * 0.3, x - 22, height * 0.7, x + 16, height);
    pen.lineTo(x + 30, height);
    pen.bezierCurveTo(x - 4, height * 0.7, x + 52, height * 0.3, x + 14, 0);
    pen.fill();
  }
};

const copyOf = (map: THREE.Texture): CanvasRenderingContext2D | null => {
  const image = map.image as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [image.width, image.height];
  const pen = canvas.getContext('2d');
  if (!pen || image.width === 0) return null;
  // Bilder aus dem Browser liegen schon gedreht im Speicher, die Kopie bekommt dieselbe Einstellung.
  pen.drawImage(image, 0, 0);
  return pen;
};

const textureLike = (map: THREE.Texture, { canvas }: CanvasRenderingContext2D): THREE.Texture => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = map.colorSpace;
  texture.anisotropy = map.anisotropy;
  [texture.wrapS, texture.wrapT, texture.flipY] = [map.wrapS, map.wrapT, map.flipY];
  return texture;
};

/** Holz, Lack und Perlmutt glänzen anders als Metall. `null`, wenn alles beim Alten bleibt. */
export const refinedSurface = (map: THREE.Texture, finish: FinishId | null): THREE.Texture | null => {
  const surface = finish && TONES[finish].surface;
  const pen = surface ? copyOf(map) : null;
  if (!surface || !pen) return null;
  const { width, height } = pen.canvas;
  const [rough, metal] = surface.map((value) => Math.round(value * 255));
  pen.fillStyle = `rgb(${rough} ${rough} ${metal})`;
  pen.fillRect(BODY_U[1] * width, 0, (BODY_U[2] - BODY_U[1]) * width, height);
  return textureLike(map, pen);
};

/** Malt Veredelung und Gravur auf eine Kopie des gebackenen Farbbilds. `null`, wenn der Browser das nicht hergibt. */
export const refined = (colour: THREE.Texture, { finish, engraved, print }: SetLook, paint: string): THREE.Texture | null => {
  if (!finish && !engraved) return null;
  const pen = copyOf(colour);
  if (!pen) return null;
  const { canvas } = pen;
  const [from, to] = [BODY_U[1] * canvas.width, BODY_U[2] * canvas.width];
  if (finish) {
    const { stops, cover, shine } = TONES[finish];
    const tone = pen.createLinearGradient(from, 0, to, 0);
    stops.forEach(([at, hex]) => tone.addColorStop(at, hex));
    pen.globalCompositeOperation = 'screen';
    pen.fillStyle = shine;
    pen.fillRect(from, 0, to - from, canvas.height);
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = cover;
    // Lack nimmt die Farbe des Flights, auch die selbst gewählte.
    pen.fillStyle = finish === 'lack' ? (print ? INKS[print.main] : paint) : tone;
    pen.fillRect(from, 0, to - from, canvas.height);
    pen.globalAlpha = 1;
    if (finish === 'holz') drawGrain(pen, from, to, canvas.height);
    if (finish === 'perlmutt') drawPearl(pen, from, to, canvas.height);
  }
  if (engraved) {
    const size = canvas.height * 0.24;
    pen.font = `700 ${size}px Georgia, serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    // Zweimal um den Umfang, so ist der Name aus jeder Richtung zu lesen.
    for (const v of [0.25, 0.75]) {
      pen.save();
      pen.translate(from + (to - from) * 0.5, canvas.height * v);
      // Die Spitze zeigt auf der Bühne nach rechts, dort soll der Name aufrecht stehen.
      pen.rotate(Math.PI);
      // Auf dunklem Metall hell, sonst dunkel mit heller Kante.
      const [edge, ink] = DARK.includes(finish) ? ['rgba(0, 0, 0, 0.7)', 'rgba(255, 236, 190, 0.95)'] : ['rgba(255, 244, 210, 0.75)', 'rgba(12, 10, 16, 0.92)'];
      pen.fillStyle = edge;
      pen.fillText(engraved, 1.5, 1.5, (to - from) * 0.86);
      pen.fillStyle = ink;
      pen.fillText(engraved, 0, 0, (to - from) * 0.86);
      pen.restore();
    }
  }
  return textureLike(colour, pen);
};
