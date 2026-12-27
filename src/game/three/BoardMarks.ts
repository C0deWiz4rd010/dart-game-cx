import * as THREE from 'three';
import type { ShadowSpot } from './dartMotion';

const SHADOWS = 12;
/** Mehr Einstiche als in einem langen Leg. Der älteste macht dem neuesten Platz. */
const HOLES = 180;
const HOLE_HALF = 0.0019;
/** Knapp vor den Feldern, aber hinter dem Draht. */
const SHADOW_Z = 0.0022;
const HOLE_Z = 0.0012;

const paint = (width: number, height: number, draw: (ink: CanvasRenderingContext2D) => void): THREE.Texture => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const ink = canvas.getContext('2d');
  if (ink) draw(ink);
  const map = new THREE.CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  return map;
};

/** Umriss eines Darts, weich gezeichnet. Unten die Spitze. */
const shadowPicture = (): THREE.Texture =>
  paint(32, 128, (ink) => {
    ink.fillStyle = '#000';
    ink.filter = 'blur(2px)';
    ink.beginPath();
    ink.moveTo(15.4, 126);
    for (const [x, y] of [[13, 98], [12, 92], [12, 52], [14.4, 47], [14.4, 40], [5, 24], [5, 10], [10, 4], [22, 4], [27, 10], [27, 24], [17.6, 40], [17.6, 47], [20, 52], [20, 92], [19, 98], [16.6, 126]]) ink.lineTo(x, y);
    ink.fill();
  });

/** Dunkler Punkt mit hellem Rand, so ist er auf jedem Feld zu sehen. */
const holePicture = (): THREE.Texture =>
  paint(32, 32, (ink) => {
    const rim = ink.createRadialGradient(16, 16, 4, 16, 16, 15);
    for (const [at, colour] of [[0, 'rgba(12,10,8,0.95)'], [0.35, 'rgba(12,10,8,0.9)'], [0.55, 'rgba(214,196,158,0.6)'], [1, 'rgba(214,196,158,0)']] as const) rim.addColorStop(at, colour);
    ink.fillStyle = rim;
    ink.fillRect(0, 0, 32, 32);
  });

/** Vorrat an Rechtecken in einem Netz, also ein Zeichenaufruf für alle. */
class Quads {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly position: THREE.BufferAttribute;
  private readonly colour: THREE.BufferAttribute;

  constructor(private readonly count: number, map: THREE.Texture, order: number) {
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(count * 12), 3);
    this.colour = new THREE.BufferAttribute(new Float32Array(count * 16).fill(1), 4);
    const uv = Array.from({ length: count }, () => [0, 0, 1, 0, 1, 1, 0, 1]).flat();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.colour);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(Array.from({ length: count }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = order;
  }

  /** Vier Ecken gegen den Uhrzeigersinn, `null` lässt den Platz leer. */
  set(i: number, corners: readonly (readonly [number, number])[] | null, z: number, alpha = 1): void {
    for (let k = 0; k < 4; k += 1) {
      const [x, y] = corners?.[k] ?? [0, 0];
      this.position.setXYZ(i * 4 + k, x, y, corners ? z : 0);
      this.colour.setW(i * 4 + k, alpha);
    }
    this.position.needsUpdate = this.colour.needsUpdate = true;
  }

  clear(): void {
    if (!this.mesh.visible) return;
    this.mesh.visible = false;
    for (let i = 0; i < this.count; i += 1) this.set(i, null, 0);
  }
}

/** Was Darts auf der Scheibe hinterlassen: Schatten, solange sie da sind, danach Einstiche. */
export class BoardMarks {
  readonly group = new THREE.Group();
  private readonly shadows = new Quads(SHADOWS, shadowPicture(), 2);
  private readonly holes = new Quads(HOLES, holePicture(), 1);
  private next = 0;

  constructor() {
    this.group.add(this.holes.mesh, this.shadows.mesh);
  }

  shade(spots: readonly ShadowSpot[]): void {
    this.shadows.mesh.visible = spots.length > 0;
    if (spots.length === 0) return;
    for (let i = 0; i < SHADOWS; i += 1) {
      const spot = spots[i];
      if (!spot) {
        this.shadows.set(i, null, 0);
        continue;
      }
      const { tip, tail, half, alpha } = spot;
      const length = Math.hypot(tail.x - tip.x, tail.y - tip.y) || 1;
      const [nx, ny] = [(-(tail.y - tip.y) / length) * half, ((tail.x - tip.x) / length) * half];
      this.shadows.set(i, [[tip.x - nx, tip.y - ny], [tip.x + nx, tip.y + ny], [tail.x + nx, tail.y + ny], [tail.x - nx, tail.y - ny]], SHADOW_Z, alpha);
    }
  }

  prick(x: number, y: number): void {
    const h = HOLE_HALF;
    this.holes.set(this.next, [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]], HOLE_Z);
    this.next = (this.next + 1) % HOLES;
    this.holes.mesh.visible = true;
  }

  /** Eine frische Scheibe. Stecken noch Darts, kommt ihr Schatten im nächsten Bild zurück. */
  smooth(): void {
    this.shade([]);
    this.holes.clear();
    this.next = 0;
  }
}
