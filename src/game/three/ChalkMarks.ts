import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOARD_MM, SEGMENTS, segmentAngle } from '../rules/board';

const MM = 0.001;
const SIZE = 128;

/** Ein Kreuz, wie mit einem Kreidestück gezogen: zwei leicht krumme Striche mit rauem Rand. */
const crossTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [SIZE, SIZE];
  const ink = canvas.getContext('2d');
  if (ink) {
    ink.lineCap = 'round';
    for (const [x0, y0, bend, x1, y1] of [[22, 26, 8, 106, 104], [104, 20, -7, 24, 108]]) {
      for (let i = 0; i < 9; i += 1) {
        // Mehrere dünne Striche nebeneinander, die Lücken dazwischen sind das Korn.
        const off = (i - 4) * 1.7;
        ink.strokeStyle = `rgba(255, 250, 236, ${0.55 + 0.4 * ((i * 7) % 3) / 2})`;
        ink.lineWidth = 1.9;
        ink.setLineDash([9 + ((i * 5) % 7), 1 + ((i * 3) % 3)]);
        ink.beginPath();
        ink.moveTo(x0 + off, y0 - off * 0.4);
        ink.quadraticCurveTo(64 + bend + off, 64 - bend, x1 + off, y1 - off * 0.4);
        ink.stroke();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/** Hausregel „Nur Ungerade“: Kalle hat die geraden Zahlen durchgestrichen. Ein Zeichenaufruf. */
export class ChalkMarks {
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

  constructor() {
    const parts = SEGMENTS.flatMap((value, i) => {
      if (value % 2 === 1) return [];
      const quad = new THREE.PlaneGeometry(34 * MM, 34 * MM);
      quad.rotateZ(((value * 37) % 30) * 0.012 - 0.18);
      const angle = segmentAngle(i);
      return [quad.translate(Math.cos(angle) * BOARD_MM.numbers * MM, Math.sin(angle) * BOARD_MM.numbers * MM, 0.9 * MM)];
    });
    this.object = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ map: crossTexture(), transparent: true, depthWrite: false }));
    parts.forEach((part) => part.dispose());
  }
}
