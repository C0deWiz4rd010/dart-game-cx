import * as THREE from 'three';

/** Was der Spieler geschafft hat und in der Bar zu sehen ist. */
export interface Honours {
  /** Gewonnene Turniere. */
  cups: number;
  /** Bestes Leg für die Kreidetafel. */
  best: string | null;
}

/** Linkes Bord und die Tafel darüber, Lage aus `room.py`. */
const SHELF = { x: -3.85, y: 1.815, z: 6.3 };
const SLATE = { x: -3.85, y: 2.182, z: 6.352, w: 0.5, h: 0.11 };
/** Mehr passen nicht nebeneinander. Weitere Siege nennt die Karte. */
const MOST_CUPS = 5;
const SPACE_M = 0.135;

const createCup = (): THREE.LatheGeometry =>
  new THREE.LatheGeometry([[0.045, 0], [0.045, 0.025], [0.013, 0.045], [0.011, 0.1], [0.044, 0.14], [0.054, 0.22], [0.046, 0.22], [0, 0.155]].map(([r, y]) => new THREE.Vector2(r, y)), 14);

/** Eigene Pokale auf dem Bord und das beste Leg mit Kreide an der Tafel. */
export class BarTrophies {
  readonly group = new THREE.Group();
  private readonly cups = new THREE.InstancedMesh(createCup(), new THREE.MeshStandardMaterial({ color: '#e0a93c', roughness: 0.32, metalness: 0.55, emissive: '#6b4208', emissiveIntensity: 0.55, side: THREE.DoubleSide }), MOST_CUPS);
  private readonly canvas = document.createElement('canvas');
  private readonly chalk: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private text: string | null = null;

  constructor() {
    this.canvas.width = 384;
    this.canvas.height = 84;
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.chalk = new THREE.Mesh(new THREE.PlaneGeometry(SLATE.w, SLATE.h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    this.chalk.position.set(SLATE.x, SLATE.y, SLATE.z);
    this.chalk.rotation.y = Math.PI;
    this.group.add(this.cups, this.chalk);
  }

  show({ cups, best }: Honours): void {
    const count = Math.min(cups, MOST_CUPS);
    this.cups.count = count;
    this.cups.visible = count > 0;
    const at = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      const x = SHELF.x + (i - (count - 1) / 2) * SPACE_M;
      this.cups.setMatrixAt(i, at.makeTranslation(x, SHELF.y, SHELF.z));
    }
    this.cups.instanceMatrix.needsUpdate = true;
    this.cups.computeBoundingSphere();
    this.chalk.visible = best !== null;
    if (best === null || best === this.text) return;
    this.text = best;
    this.write(best);
  }

  private write(text: string): void {
    const { canvas } = this;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#e9e4d2';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = '600 58px "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive';
    pen.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 12);
    (this.chalk.material.map as THREE.CanvasTexture).needsUpdate = true;
  }
}
