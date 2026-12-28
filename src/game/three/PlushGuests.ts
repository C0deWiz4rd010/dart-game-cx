import * as THREE from 'three';
import { PLUSH_SHEET, type PlushId } from '../arcade/plush';
import { loadTexture } from './assets';

type Seat = readonly [x: number, y: number, z: number, size: number];
/** Hier sitzen sie in der Kneipe: Fensterbänke, Rückenlehne am Stammtisch und oben auf der Musikbox. */
const SEATS: Record<PlushId, Seat> = {
  krake: [4.25, 1.325, 2.0, 0.22], pommes: [4.25, 1.325, 2.32, 0.21], hai: [4.25, 1.325, 2.66, 0.23], donut: [4.25, 1.325, 2.95, 0.19],
  hund: [2.15, 1.41, 0.26, 0.24],
  geist: [-4.02, 1.172, 0.05, 0.19], pilz: [-3.55, 1.172, 0.05, 0.19], zwanzig: [-2.85, 1.172, 0.05, 0.2], drache: [-2.38, 1.172, 0.05, 0.21],
  kaktus: [-4.25, 1.325, 2.0, 0.21], ente: [-4.25, 1.325, 2.28, 0.19], fledermaus: [-4.25, 1.325, 2.52, 0.2]
};
/** So viel Luft ist im Bilderbogen unter jedem Tier. */
const FOOT = 0.14;
/** Kneipenlicht: warm und etwas dunkler als im hellen Greifautomaten. */
const LIGHT = '#dcae7c';

/** Gewonnene Plüschtiere wohnen in der Kneipe. Alle zusammen sind ein Netz, jedes dreht sich leise zum Betrachter. */
export class PlushGuests {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  private seats: Seat[] = [];
  private visit = 0;

  async show(toys: readonly PlushId[]): Promise<void> {
    this.clear();
    if (toys.length === 0) return;
    const { visit } = this;
    const map = await loadTexture('arcade/pluesch.webp', { srgb: true, timeoutMs: 10_000 });
    if (!map) return;
    if (visit !== this.visit) return map.dispose();
    this.seats = toys.map((id) => SEATS[id]);
    const uv = toys.flatMap((id) => {
      const at = PLUSH_SHEET.indexOf(id);
      const [u, v] = [(at % 4) / 4, 1 - Math.floor(at / 4) / 3];
      return [u, v - 1 / 3, u + 0.25, v - 1 / 3, u + 0.25, v, u, v];
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(toys.length * 12), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(toys.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, color: LIGHT, alphaTest: 0.5, toneMapped: false }));
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  update(eye: THREE.Vector3): void {
    if (!this.mesh) return;
    const place = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.seats.forEach(([x, y, z, size], i) => {
      const [dx, dz] = [eye.x - x, eye.z - z];
      const far = Math.hypot(dx, dz) || 1;
      const [rx, rz] = [(dz / far) * size * 0.5, (-dx / far) * size * 0.5];
      const low = y - size * FOOT;
      place.setXYZ(i * 4, x - rx, low, z - rz);
      place.setXYZ(i * 4 + 1, x + rx, low, z + rz);
      place.setXYZ(i * 4 + 2, x + rx, low + size, z + rz);
      place.setXYZ(i * 4 + 3, x - rx, low + size, z - rz);
    });
    place.needsUpdate = true;
  }

  clear(): void {
    this.visit += 1;
    this.mesh?.material.map?.dispose();
    this.mesh?.material.dispose();
    this.mesh?.geometry.dispose();
    this.mesh = null;
    this.group.clear();
  }
}
