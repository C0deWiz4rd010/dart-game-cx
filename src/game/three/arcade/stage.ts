import * as THREE from 'three';
import type { Game } from '../../arcade/core';

/** Freier Bereich der Leinwand in Bildpunkten, `w` und `h` sind die ganze Leinwand. */
export interface Frame {
  w: number;
  h: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Ein Spielgerät in 3D. Es leiht sich die Leinwand der Bar, solange davor gespielt wird. */
export interface Guest {
  render(renderer: THREE.WebGLRenderer): void;
}
export interface DeviceView extends Guest {
  /** Passt die Kamera so ein, dass das Gerät den freien Platz füllt. */
  frame(frame: Frame): void;
  /** `ahead`: Zeit seit dem letzten gerechneten Schritt in Sekunden. */
  update(game: Game, dtMs: number, ahead: number): void;
  dispose(): void;
}

/** Hintergrund: die Halle ganz unscharf, nur ihre Lichter. */
export const blurredHall = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ink = canvas.getContext('2d');
  if (ink) {
    const sky = ink.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#1a0f3c');
    sky.addColorStop(0.5, '#120a2a');
    sky.addColorStop(1, '#07050f');
    ink.fillStyle = sky;
    ink.fillRect(0, 0, 256, 256);
    ink.globalCompositeOperation = 'lighter';
    // Immer dieselben Flecken, sonst sähe der Raum bei jedem Spiel anders aus.
    for (let i = 0; i < 26; i += 1) {
      const [x, y, r] = [(i * 73) % 256, (i * 41 + (i % 3) * 30) % 200, 4 + ((i * 17) % 9)];
      const spot = ink.createRadialGradient(x, y, r * 0.6, x, y, r);
      const tint = ['255,79,158', '53,214,255', '255,181,42', '162,75,255'][i % 4];
      spot.addColorStop(0, `rgba(${tint},0.10)`);
      spot.addColorStop(0.8, `rgba(${tint},0.14)`);
      spot.addColorStop(1, `rgba(${tint},0)`);
      ink.fillStyle = spot;
      ink.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};

/** Schneidet den Hintergrund zu, statt ihn zu verzerren. */
export const cover = (map: THREE.Texture, { w, h }: Frame): void => {
  map.repeat.set(Math.min(w / h, 1), Math.min(h / w, 1));
  map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2);
};

/** Weicher runder Fleck für Lichter und Schatten. */
export const softDot = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ink = canvas.getContext('2d');
  if (ink) {
    const spot = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
    spot.addColorStop(0, 'rgba(255,255,255,1)');
    spot.addColorStop(0.42, 'rgba(255,255,255,0.75)');
    spot.addColorStop(0.62, 'rgba(255,255,255,0.22)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    ink.fillStyle = spot;
    ink.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
};

/**
 * Rückt die Kamera so nah heran, dass alle `corners` in den freien Bereich passen, und schiebt das Bild dorthin.
 * `pitch` ist der Blickwinkel nach unten in Grad.
 */
export const fitDevice = (camera: THREE.PerspectiveCamera, corners: readonly THREE.Vector3[], { w, h, left, top, right, bottom }: Frame, pitch: number, turn = 0): void => {
  const [roomW, roomH] = [Math.max(right - left, 40), Math.max(bottom - top, 40)];
  const middle = new THREE.Box3().setFromPoints([...corners]).getCenter(new THREE.Vector3());
  const down = THREE.MathUtils.degToRad(pitch);
  const from = new THREE.Vector3(Math.sin(turn) * Math.cos(down), Math.sin(down), Math.cos(turn) * Math.cos(down));
  camera.aspect = w / h;
  camera.clearViewOffset();
  const at = new THREE.Vector3();
  let [near, far] = [20, 2000];
  let box = { x0: 0, x1: 0, y0: 0, y1: 0 };
  for (let i = 0; i < 24; i += 1) {
    const distance = (near + far) / 2;
    camera.position.copy(middle).addScaledVector(from, distance);
    camera.lookAt(middle);
    camera.near = Math.max(distance / 12, 1);
    camera.far = distance * 4;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    for (const corner of corners) {
      at.copy(corner).project(camera);
      const [x, y] = [((at.x + 1) / 2) * w, ((1 - at.y) / 2) * h];
      box = { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) };
    }
    if (box.x1 - box.x0 > roomW || box.y1 - box.y0 > roomH || !Number.isFinite(box.x0)) near = distance;
    else far = distance;
  }
  camera.setViewOffset(w, h, (box.x0 + box.x1) / 2 - (left + right) / 2, (box.y0 + box.y1) / 2 - (top + bottom) / 2, w, h);
};
