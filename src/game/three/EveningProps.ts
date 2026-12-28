import * as THREE from 'three';
import { CANDLES, EVENING_PLACES, type Evening, type EveningId } from '../bar/evenings';
import type { FigureId } from '../characters/figures';
import { loadGltf, loadTexture } from './assets';
import { PubTv } from './PubTv';

const TIMEOUT_MS = 10_000;
/** Docht der Flaschenkerze über ihrem Fuß, und die drei Kerzen der Torte. */
const WICK_Y = 0.345;
const CAKE_FLAMES = [-0.036, 0, 0.036].map((x) => ({ x: -x, y: 0.252, z: -0.008 }));
const FLAME_M = 0.4;
const CAKE_FLAME_M = 0.15;
/** Die Wimpelkette hängt quer vor der Theke, so hoch, dass niemand anstößt. */
const BUNTING = { x: 0, y: 2.9, z: 3.95 };
/** Der Fernseher schaut schräg in den Raum. */
const TV = { x: 3.7, y: 2.2, z: 0.56, turn: -0.72, size: 1.18 };
/** Wie hoch der Hut über dem Scheitel sitzt, wie weit hinten und wie schräg. Mützen und Frisuren brauchen mehr Platz. */
const HAT = [0, 0, -0.12] as const;
const HATS: Partial<Record<FigureId, readonly [number, number, number]>> = { rex: [0.05, 0.01, -0.2] };
const PARTS: Record<EveningId, readonly string[]> = { strom: ['kasten', 'kerze'], geburtstag: ['torte', 'wimpel', 'hut'], quiz: ['tafel'], fernsehen: ['fernseher', 'schirm'] };

/** Requisiten der besonderen Abende aus `tools/blender/abende.py`. Ihr Licht ist im Bild, je Teil kostet es einen Zeichenaufruf. */
export class EveningProps {
  readonly group = new THREE.Group();
  private hat: THREE.Mesh | null = null;
  onBig: () => void = () => undefined;
  private flames: THREE.Points | null = null;
  private tv: PubTv | null = null;
  private map: THREE.Texture | null = null;
  private evening: Evening | null = null;
  private isLit = true;
  private ms = 0;
  private visit = 0;

  async show(evening: Evening | null): Promise<void> {
    this.clear();
    const { visit } = this;
    this.evening = evening;
    if (!evening) return;
    const [gltf, map] = await Promise.all([loadGltf('room/abende.glb', TIMEOUT_MS), loadTexture('room/abende.webp', { srgb: true, timeoutMs: TIMEOUT_MS })]);
    const meshes: THREE.Mesh[] = [];
    gltf?.scene.traverse((node) => node instanceof THREE.Mesh && meshes.push(node));
    for (const { material } of meshes) (material as THREE.Material).dispose();
    const wanted = PARTS[evening.id];
    if (!map || visit !== this.visit) {
      map?.dispose();
      for (const { geometry } of meshes) geometry.dispose();
      return;
    }
    map.flipY = false;
    this.map = map;
    const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    for (const mesh of meshes) {
      const geometry = mesh.geometry as THREE.BufferGeometry;
      if (!wanted.includes(mesh.name)) geometry.dispose();
      else this.place(mesh.name, geometry, material, evening);
    }
  }

  private place(name: string, geometry: THREE.BufferGeometry, material: THREE.MeshBasicMaterial, { id, match }: Evening): void {
    if (name === 'kerze') {
      const candles = new THREE.InstancedMesh(geometry, material, CANDLES.length);
      const matrix = new THREE.Matrix4();
      CANDLES.forEach(({ x, y, z }, i) => candles.setMatrixAt(i, matrix.makeRotationY(i * 1.9).setPosition(x, y, z)));
      candles.computeBoundingSphere();
      this.group.add(candles);
      this.light(CANDLES.map(({ x, y, z }) => ({ x, y: y + WICK_Y + 0.03, z })), FLAME_M);
      return;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    if (name === 'hut') {
      this.hat = mesh;
      return;
    }
    const { at } = EVENING_PLACES[id];
    if (name === 'wimpel') mesh.position.set(BUNTING.x, BUNTING.y, BUNTING.z);
    else if (name === 'kasten') mesh.position.set(at.x, at.y - 0.18, 0.035);
    else if (id === 'fernsehen') {
      mesh.position.set(TV.x, TV.y, TV.z);
      mesh.rotation.y = TV.turn;
      mesh.scale.setScalar(TV.size);
    } else {
      mesh.position.set(at.x, 1.121, at.z);
      mesh.rotation.y = Math.PI;
    }
    if (name === 'schirm') {
      this.tv = new PubTv();
      this.tv.tune(match);
      this.tv.onBig = () => this.onBig();
      mesh.material = new THREE.MeshBasicMaterial({ map: this.tv.map, toneMapped: false });
    }
    if (name === 'torte') this.light(CAKE_FLAMES.map(({ x, y, z }) => ({ x: at.x + x, y: 1.121 + y, z: at.z + z })), CAKE_FLAME_M);
    this.group.add(mesh);
  }

  /** Alle Flammen sind ein einziger Zeichenaufruf. */
  private light(spots: readonly { x: number; y: number; z: number }[], size: number): void {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(({ x, y, z }) => [x, y, z]), 3));
    this.flames = new THREE.Points(geometry, new THREE.PointsMaterial({ map: flame(), size, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    this.flames.name = 'flammen';
    this.flames.userData.size = size;
    this.flames.visible = this.isLit;
    this.group.add(this.flames);
  }

  /** Setzt dem Geburtstagskind den Partyhut auf, auch über Mütze und Haare. */
  crown(figure: THREE.Object3D, id: FigureId): void {
    const socket = figure.getObjectByName('socket_head');
    if (!this.hat || !socket) return;
    const [up, back, tilt] = HATS[id] ?? HAT;
    this.hat.position.set(0, up, back);
    this.hat.rotation.set(tilt, 0, 0.12);
    socket.add(this.hat);
  }

  /** Kerzen an oder aus. */
  burn(on: boolean): void {
    this.isLit = on;
    if (this.flames) this.flames.visible = on;
  }

  update(dtMs: number, calm: boolean): void {
    if (!this.evening) return;
    this.tv?.update(dtMs, calm);
    if (!this.flames?.visible || calm) return;
    this.ms += dtMs;
    const t = this.ms / 1000;
    const sway = 1 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 12.7 + 1);
    (this.flames.material as THREE.PointsMaterial).size = (this.flames.userData.size as number) * sway;
  }

  clear(): void {
    this.visit += 1;
    this.evening = null;
    this.isLit = true;
    this.hat?.removeFromParent();
    this.hat?.geometry.dispose();
    this.hat = null;
    for (const child of [...this.group.children] as (THREE.Mesh | THREE.Points)[]) {
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      if (child instanceof THREE.InstancedMesh) child.dispose();
      child.removeFromParent();
    }
    (this.flames?.material as THREE.PointsMaterial | undefined)?.map?.dispose();
    this.flames = null;
    this.tv?.dispose();
    this.tv = null;
    this.map?.dispose();
    this.map = null;
  }
}

/** Flamme mit warmem Schein, einmal gemalt. */
const flame = (): THREE.Texture => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  const glow = c.createRadialGradient(48, 50, 2, 48, 50, 47);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)');
  glow.addColorStop(0.3, 'rgba(255,140,40,0.2)');
  glow.addColorStop(1, 'rgba(255,110,20,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 96, 96);
  for (const [w, top, low, color] of [[9, 22, 62, '#ff9a2e'], [6, 32, 61, '#ffd060'], [3.4, 43, 60, '#fff6d8']] as const) {
    c.beginPath();
    c.moveTo(48, top);
    c.bezierCurveTo(48 + w * 0.5, top + 12, 48 + w, low - 16, 48 + w * 0.8, low - 7);
    c.quadraticCurveTo(48, low + 6, 48 - w * 0.8, low - 7);
    c.bezierCurveTo(48 - w, low - 16, 48 - w * 0.5, top + 12, 48, top);
    c.fillStyle = color;
    c.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};
