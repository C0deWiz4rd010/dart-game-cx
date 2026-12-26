import * as THREE from 'three';
import { BODY_U } from '../darts/form';
import type { SetLook } from '../rpg/gear';
import type { FinishId } from '../rpg/state';

/** Farbverlauf über die Länge des Barrels. Die Struktur darunter bleibt sichtbar. */
const TONES: Record<FinishId, { stops: readonly (readonly [number, string])[]; cover: number; shine: string }> = {
  gold: { stops: [[0, '#f6cf63'], [0.5, '#ffe9a0'], [1, '#d99a2b']], cover: 0.62, shine: '#6b4a10' },
  schwarzchrom: { stops: [[0, '#20242c'], [0.45, '#596273'], [0.6, '#2a303b'], [1, '#14171d']], cover: 0.72, shine: '#1a2230' },
  anlauf: { stops: [[0, '#e8b64c'], [0.25, '#c8553d'], [0.45, '#8a3aa8'], [0.68, '#2f66d8'], [1, '#48c6d9']], cover: 0.66, shine: '#2a1c3a' }
};

/** Malt Veredelung und Gravur auf eine Kopie des gebackenen Farbbilds. `null`, wenn der Browser das nicht hergibt. */
export const refined = (colour: THREE.Texture, { finish, engraved }: SetLook): THREE.Texture | null => {
  const image = colour.image as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [image.width, image.height];
  const pen = canvas.getContext('2d');
  if (!pen || image.width === 0) return null;
  // Bilder aus dem Browser liegen schon gedreht im Speicher, die Kopie bekommt dieselbe Einstellung.
  pen.drawImage(image, 0, 0);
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
    pen.fillStyle = tone;
    pen.fillRect(from, 0, to - from, canvas.height);
    pen.globalAlpha = 1;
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
      const [edge, ink] = finish === 'schwarzchrom' || finish === 'anlauf' ? ['rgba(0, 0, 0, 0.7)', 'rgba(255, 236, 190, 0.95)'] : ['rgba(255, 244, 210, 0.75)', 'rgba(12, 10, 16, 0.92)'];
      pen.fillStyle = edge;
      pen.fillText(engraved, 1.5, 1.5, (to - from) * 0.86);
      pen.fillStyle = ink;
      pen.fillText(engraved, 0, 0, (to - from) * 0.86);
      pen.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colour.colorSpace;
  texture.anisotropy = colour.anisotropy;
  [texture.wrapS, texture.wrapT, texture.flipY] = [colour.wrapS, colour.wrapT, colour.flipY];
  return texture;
};
