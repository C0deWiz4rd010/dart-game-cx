import * as THREE from 'three';
import type { Decor } from '../bar/decor';
import { loadGltf, loadTexture } from './assets';

const TIMEOUT_MS = 10000;
/** Ein Atemzug des Hundes. */
const BREATH_MS = 3400;
const BREATH = 0.035;
/** Der Hund liegt so hoch im Korb. */
const DOG_Y = 0.085;

/** Gekaufte Einrichtung der Bar. Ihr Licht ist wie beim Raum fertig im Bild, je Stück kostet sie einen Zeichenaufruf. */
export class BarDecor {
  readonly group = new THREE.Group();
  private readonly shadows = new THREE.Group();
  private parts: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private dog: THREE.Mesh | null = null;
  private ms = 0;
  private wanted: readonly Decor[] = [];
  /** Lädt nur einmal je Besuch und nur, wenn es etwas zu zeigen gibt. */
  private loading: Promise<void> | null = null;
  private visit = 0;

  constructor(private readonly shadow: THREE.Mesh) {
    this.group.add(this.shadows);
  }

  show(decor: readonly Decor[]): Promise<void> {
    this.wanted = decor;
    if (decor.length > 0) this.loading ??= this.load();
    this.apply();
    return this.loading ?? Promise.resolve();
  }

  update(dtMs: number, calm: boolean): void {
    if (!this.dog?.visible || calm) return;
    this.ms = (this.ms + dtMs) % BREATH_MS;
    this.dog.scale.y = 1 + BREATH * (0.5 - 0.5 * Math.cos((this.ms / BREATH_MS) * Math.PI * 2));
  }

  clear(): void {
    this.visit += 1;
    this.loading = null;
    this.dog = null;
    this.parts[0]?.material.map?.dispose();
    this.parts[0]?.material.dispose();
    for (const part of this.parts.splice(0)) {
      part.geometry.dispose();
      part.removeFromParent();
    }
    this.shadows.clear();
  }

  private async load(): Promise<void> {
    const { visit } = this;
    const [gltf, map] = await Promise.all([loadGltf('room/einrichtung.glb', TIMEOUT_MS), loadTexture('room/einrichtung-extra.webp', { srgb: true, timeoutMs: TIMEOUT_MS })]);
    const meshes: THREE.Mesh[] = [];
    gltf?.scene.traverse((node) => node instanceof THREE.Mesh && meshes.push(node));
    for (const { material } of meshes) (material as THREE.Material).dispose();
    if (!map || meshes.length === 0 || visit !== this.visit) {
      map?.dispose();
      for (const { geometry } of meshes) geometry.dispose();
      // Beim nächsten Ansehen oder Kauf darf es wieder versucht werden.
      if (visit === this.visit) this.loading = null;
      return;
    }
    map.flipY = false;
    const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    this.parts = meshes.map((mesh) => {
      const part = new THREE.Mesh(mesh.geometry as THREE.BufferGeometry, material);
      part.name = mesh.name;
      part.position.copy(mesh.position);
      if (mesh.name === 'hund') {
        // Er atmet von seinem Kissen aus, nicht vom Fußboden.
        part.geometry.translate(0, mesh.position.y - DOG_Y, 0);
        part.position.y = DOG_Y;
        this.dog = part;
      }
      this.group.add(part);
      return part;
    });
    this.apply();
  }

  private apply(): void {
    const names = new Set(this.wanted.flatMap(({ parts }) => parts));
    for (const part of this.parts) part.visible = names.has(part.name);
    this.shadows.clear();
    if (this.parts.length === 0) return;
    for (const { at, shadow } of this.wanted) {
      if (!shadow) continue;
      const spot = this.shadow.clone();
      // Der Fußschatten misst 0,75 auf 0,6 Meter.
      spot.scale.set((shadow[0] * 2) / 0.75, (shadow[1] * 2) / 0.6, 1);
      spot.position.set(at.x, 0.007, at.z);
      this.shadows.add(spot);
    }
  }
}
