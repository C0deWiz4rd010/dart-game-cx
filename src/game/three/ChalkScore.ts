import * as THREE from 'three';
import { rivalById } from '../ai/roster';
import type { PubGame } from '../bar/PubGame';

/** Rechte Kreidetafel neben der Scheibe, Lage aus `room.py`. */
const SLATE = { x: 0.78, y: 1.75, z: -0.012, w: 0.42, h: 0.7 };
const PIXELS = { w: 252, h: 420 };

/** Spielstand der Gäste mit Kreide auf der Tafel neben der Scheibe. */
export class ChalkScore {
  readonly object: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');

  constructor() {
    this.canvas.width = PIXELS.w;
    this.canvas.height = PIXELS.h;
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(SLATE.w, SLATE.h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    this.object.position.set(SLATE.x, SLATE.y, SLATE.z);
    this.object.visible = false;
  }

  clear(): void {
    this.object.visible = false;
  }

  show({ who, rests, winner }: PubGame): void {
    const pen = this.canvas.getContext('2d');
    if (!pen) return;
    const { w, h } = PIXELS;
    const font = (size: number): string => `600 ${size}px "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive`;
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = pen.strokeStyle = '#e9e4d2';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineWidth = 4;
    who.forEach((id, i) => {
      const top = i * (h / 2);
      pen.font = font(38);
      pen.fillText(rivalById(id).name, w / 2, top + 48, w - 20);
      pen.font = font(76);
      pen.fillText(String(rests[i]), w / 2, top + 130, w - 20);
      if (winner !== i) return;
      pen.beginPath();
      pen.ellipse(w / 2, top + 128, 74, 52, -0.06, 0, Math.PI * 2);
      pen.stroke();
    });
    pen.beginPath();
    pen.moveTo(28, h / 2 + 2);
    pen.lineTo(w - 28, h / 2 - 3);
    pen.stroke();
    (this.object.material.map as THREE.CanvasTexture).needsUpdate = true;
    this.object.visible = true;
  }
}
