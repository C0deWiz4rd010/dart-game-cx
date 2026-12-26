import * as THREE from 'three';
import type { HighScore } from '../bar/arcadeScores';

/** Lage der Anzeigetafel aus `spielhalle.py`. */
const BOARD = { x: -2.5, y: 1.62, z: 0.004, w: 0.86, h: 1.08 };
const PIXELS = { w: 516, h: 648 };
const FONT = 'Consolas, "Courier New", ui-monospace, monospace';
const COLOURS = ['#ffd84d', '#ff7ac0', '#ff9b52', '#7df0c8', '#7fd0ff', '#b7a4ff', '#d5d9f2', '#d5d9f2'];

export interface ScoreNotice {
  title: string;
  game: string;
  rows: readonly HighScore[];
}

/** Bestenliste an der Wand der Spielhalle, der eigene Platz leuchtet. */
export class ScoreBoard {
  readonly object: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');

  constructor() {
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    this.object.position.set(BOARD.x, BOARD.y, BOARD.z);
    this.object.visible = false;
  }

  /** Gibt auch den Bildspeicher frei. */
  clear(): void {
    this.object.visible = false;
    this.object.material.map?.dispose();
  }

  show({ title, game, rows }: ScoreNotice): void {
    this.canvas.width = PIXELS.w;
    this.canvas.height = PIXELS.h;
    const pen = this.canvas.getContext('2d');
    if (!pen) return;
    pen.fillStyle = '#0a0b1e';
    pen.fillRect(0, 0, PIXELS.w, PIXELS.h);
    pen.textBaseline = 'middle';
    const write = (text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign, most: number): void => {
      pen.font = `700 ${size}px ${FONT}`;
      pen.textAlign = align;
      pen.fillStyle = colour;
      pen.shadowColor = colour;
      pen.shadowBlur = 12;
      pen.fillText(text, x, y, most);
      pen.shadowBlur = 0;
    };
    write(title, PIXELS.w / 2, 54, 54, '#ff5fa2', 'center', PIXELS.w - 40);
    write(game, PIXELS.w / 2, 108, 30, '#7fd0ff', 'center', PIXELS.w - 40);
    rows.forEach(({ name, points, own }, i) => {
      const y = 172 + i * 57;
      if (own) {
        pen.fillStyle = '#3b1a52';
        pen.fillRect(18, y - 27, PIXELS.w - 36, 54);
      }
      const colour = own ? '#ffffff' : COLOURS[i];
      write(`${i + 1}`, 60, y, 38, colour, 'right', 44);
      write(name, 88, y, 38, colour, 'left', 270);
      write(points > 0 ? String(points) : '---', PIXELS.w - 34, y, 38, colour, 'right', 120);
    });
    // Zeilen wie auf einem alten Bildschirm
    pen.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < PIXELS.h; y += 4) pen.fillRect(0, y, PIXELS.w, 1);
    (this.object.material.map as THREE.CanvasTexture).needsUpdate = true;
    this.object.visible = true;
  }
}
