import * as THREE from 'three';
import type { DecorId } from '../bar/decor';

const SIGN = { w: 1.9, h: 0.5, x: 4.92, y: 2.74, z: 3.05 };
const BALL = { x: 0, y: 2.62, z: 2.35, r: 0.2 };
const SPOTS = 46;
const FLOOR = { w: 1.5, d: 1.9, z: 1.35, cols: 6, rows: 8 };
const FLOOR_MS = 260;
const NEON = ['#ff4f9a', '#7a5cff', '#22d3ee', '#ffd23f'].map((colour) => new THREE.Color(colour));

/** Was man bei Lotte kaufen kann. Alles entsteht im Code, dafür braucht es keine Dateien. */
export class ArcadeDecor {
  readonly group = new THREE.Group();
  private readonly parts = new Map<DecorId, THREE.Object3D>();
  private spots: THREE.InstancedMesh | null = null;
  private tiles: THREE.DataTexture | null = null;
  private ms = 0;
  private stepMs = FLOOR_MS;
  private step = 0;

  show(ids: readonly DecorId[], name: string): void {
    const make: Partial<Record<DecorId, () => THREE.Object3D>> = { schild: () => sign(name), discokugel: () => this.ball(), leuchtboden: () => this.dance() };
    for (const id of ids) {
      if (this.parts.has(id)) continue;
      const part = make[id]?.();
      if (!part) continue;
      this.parts.set(id, part);
      this.group.add(part);
    }
  }

  update(dtMs: number, calm: boolean): void {
    if (calm || this.parts.size === 0) return;
    this.ms += dtMs;
    const ball = this.parts.get('discokugel');
    if (ball) {
      ball.children[0].rotation.y = this.ms * 0.00035;
      this.placeSpots(this.ms * 0.00035);
    }
    if (!this.tiles) return;
    this.stepMs += dtMs;
    if (this.stepMs < FLOOR_MS) return;
    this.stepMs = 0;
    this.step += 1;
    this.paint();
  }

  clear(): void {
    this.group.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const material = node.material as THREE.MeshBasicMaterial;
      material.map?.dispose();
      material.dispose();
      (node.geometry as THREE.BufferGeometry).dispose();
    });
    this.spots?.dispose();
    this.spots = this.tiles = null;
    this.parts.clear();
    this.group.clear();
  }

  private ball(): THREE.Group {
    const group = new THREE.Group();
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(BALL.r, 18, 12), new THREE.MeshStandardMaterial({ color: '#f4f2ff', metalness: 1, roughness: 0.12, flatShading: true, envMapIntensity: 2.6 }));
    mirror.position.set(BALL.x, BALL.y, BALL.z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.16 - BALL.y - BALL.r, 6), new THREE.MeshBasicMaterial({ color: '#4a4a60' }));
    rod.position.set(BALL.x, (3.16 + BALL.y + BALL.r) / 2, BALL.z);
    const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), SPOTS);
    for (let i = 0; i < SPOTS; i += 1) dots.setColorAt(i, NEON[i % NEON.length]);
    dots.frustumCulled = false;
    this.spots = dots;
    this.placeSpots(0);
    group.add(mirror, rod, dots);
    return group;
  }

  /** Lichtpunkte wandern im Kreis über den Boden. */
  private placeSpots(turn: number): void {
    if (!this.spots) return;
    for (let i = 0; i < SPOTS; i += 1) {
      const far = 0.7 + 2.3 * Math.sqrt((i + 0.5) / SPOTS);
      const angle = i * 2.39996 + turn;
      // Schräg getroffen zieht sich der Punkt in die Länge.
      matrix.compose(point.set(BALL.x + Math.sin(angle) * far, 0.016, BALL.z + Math.cos(angle) * far), quaternion.setFromEuler(euler.set(-Math.PI / 2, 0, angle)), scale.set(1, 1 + far * 0.35, 1));
      this.spots.setMatrixAt(i, matrix);
    }
    this.spots.instanceMatrix.needsUpdate = true;
  }

  private dance(): THREE.Mesh {
    const { w, d, z, cols, rows } = FLOOR;
    this.tiles = new THREE.DataTexture(new Uint8Array(cols * rows * 4), cols, rows);
    this.tiles.colorSpace = THREE.SRGBColorSpace;
    this.tiles.magFilter = THREE.NearestFilter;
    this.paint();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: this.tiles, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.006, z);
    return mesh;
  }

  /** Eine Welle läuft zum Automaten, jede vierte Kachel bleibt dunkel. */
  private paint(): void {
    if (!this.tiles) return;
    const { cols, rows } = FLOOR;
    const data = this.tiles.image.data as Uint8Array;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const k = y * cols + x;
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((y + Math.abs(x - 2.5) * 0.8 - this.step) * 0.9));
        const { r, g, b } = NEON[(x * 3 + y * 5 + Math.floor(this.step / 6)) % NEON.length];
        data.set([r * 255 * glow, g * 255 * glow, b * 255 * glow, (x + y * 2) % 4 === 0 ? 40 : 255], k * 4);
      }
    }
    this.tiles.needsUpdate = true;
  }
}

const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();
const scale = new THREE.Vector3();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();

/** Leuchtschrift mit dem Namen des Spielers über dem Fenster. */
const sign = (name: string): THREE.Mesh => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [760, 200];
  const pen = canvas.getContext('2d');
  if (pen) {
    const [w, h] = [canvas.width, canvas.height];
    pen.fillStyle = 'rgba(14, 10, 34, 0.92)';
    pen.beginPath();
    pen.roundRect(4, 4, w - 8, h - 8, 34);
    pen.fill();
    const tube = (colour: string, draw: () => void): void => {
      for (const [blur, width, tint] of [[34, 10, colour], [14, 8, colour], [0, 3, '#ffffff']] as const) {
        [pen.shadowColor, pen.shadowBlur, pen.lineWidth, pen.strokeStyle] = [colour, blur, width, tint];
        draw();
      }
      pen.shadowBlur = 0;
    };
    pen.lineJoin = pen.lineCap = 'round';
    tube('#22d3ee', () => {
      pen.beginPath();
      pen.roundRect(20, 20, w - 40, h - 40, 26);
      pen.stroke();
    });
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = 'italic 700 112px "Segoe Script", "Brush Script MT", "Segoe UI", system-ui, sans-serif';
    tube('#ff4f9a', () => pen.strokeText(name, w / 2, h / 2 + 6, w - 110));
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
  mesh.position.set(SIGN.x, SIGN.y, SIGN.z);
  mesh.rotation.y = -Math.PI / 2;
  return mesh;
};
