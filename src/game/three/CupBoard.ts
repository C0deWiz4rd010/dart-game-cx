import * as THREE from 'three';
import type { PlanPair } from '../career/hall';

/** Lage der Tafel aus `halle_teile.py` und `palast_teile.py`. */
const BOARDS = { halle: { x: -2.1, y: 1.62, z: 0.013, w: 1.44, h: 1 }, palast: { x: -3.4, y: 1.72, z: 0.023, w: 2.4, h: 1.42 } } as const;
export type BoardSite = keyof typeof BOARDS;
/** Auf die Tafel des Palasts passen acht Paarungen untereinander, sie braucht mehr Bildpunkte. */
const HIGH: Record<BoardSite, number> = { halle: 600, palast: 900 };
const ROW = 45;
const TOP = 104;
const FONT = '"Segoe UI", system-ui, sans-serif';

/** Was auf der Tafel steht. */
export interface CupNotice {
  title: string;
  rounds: readonly string[];
  plan: readonly (readonly PlanPair[])[] | null;
  /** Statt des Plans, wenn kein Turnier läuft. */
  empty: string;
}

/** Turnierplan an der Bühnenwand mit den echten Paarungen. */
export class CupBoard {
  readonly object: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');

  constructor() {
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    this.object.visible = false;
  }

  /** Gibt auch den Bildspeicher frei, die Tafel gibt es nur in der Halle. */
  clear(): void {
    this.object.visible = false;
    this.object.material.map?.dispose();
  }

  show({ title, rounds, plan, empty }: CupNotice, site: BoardSite): void {
    const { x, y, z, w, h } = BOARDS[site];
    const high = HIGH[site];
    this.object.position.set(x, y, z);
    this.object.scale.set(w, h, 1);
    const wide = Math.round((high * w) / h);
    // Neue Maße brauchen eine neue Textur auf der Karte.
    this.object.material.map?.dispose();
    this.canvas.width = wide;
    this.canvas.height = high;
    const column = wide / rounds.length;
    const pen = this.canvas.getContext('2d');
    if (!pen) return;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = '#ffd27a';
    pen.font = `700 44px ${FONT}`;
    pen.fillText(title, wide / 2, 40);
    if (!plan) {
      pen.fillStyle = '#c9d6f2';
      pen.font = `600 40px ${FONT}`;
      pen.fillText(empty, wide / 2, high / 2, wide - 60);
    }
    plan?.forEach((pairs, round) => {
      const room = (high - TOP) / pairs.length;
      pen.textAlign = 'center';
      pen.fillStyle = '#8fa8d8';
      pen.font = `600 25px ${FONT}`;
      pen.fillText(rounds[round], column * (round + 0.5), 86, column - 20);
      pairs.forEach((pair, i) => this.drawPair(pen, pair, column, column * round + 14, TOP + room * (i + 0.5), round < plan.length - 1 ? room / 2 : 0, i % 2 === 0, Math.min(ROW, room / 2 - 4)));
    });
    (this.object.material.map as THREE.CanvasTexture).needsUpdate = true;
    this.object.visible = true;
  }

  /** Zwei Namen übereinander, dazu die Linie zur nächsten Runde. */
  private drawPair(pen: CanvasRenderingContext2D, { names, winner, own }: PlanPair, column: number, x: number, y: number, reach: number, isUpper: boolean, h: number): void {
    const w = column - 44;
    names.forEach((name, seat) => {
      const top = y - h + seat * h;
      pen.fillStyle = own === seat ? '#7a5312' : '#1c2c50';
      pen.fillRect(x, top + 2, w, h - 4);
      pen.textAlign = 'left';
      pen.fillStyle = winner === seat ? '#ffd98a' : winner !== null ? '#7486ab' : name === null ? '#5f7096' : '#f2f5ff';
      pen.font = `${winner === seat || own === seat ? 700 : 500} 31px ${FONT}`;
      pen.fillText(name ?? '…', x + 14, top + h / 2 + 1, w - 26);
    });
    if (reach === 0) return;
    pen.strokeStyle = '#5f7fb8';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(x + w, y);
    pen.lineTo(x + w + 15, y);
    pen.lineTo(x + w + 15, y + (isUpper ? reach : -reach));
    pen.lineTo(x + w + 30, y + (isUpper ? reach : -reach));
    pen.stroke();
  }
}
