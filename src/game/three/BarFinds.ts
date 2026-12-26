import * as THREE from 'three';
import { COASTERS } from '../album/coasters';
import { FINDS, PICK_M, type Find } from '../bar/finds';
import type { Spot } from '../bar/floor';
import { loadTexture } from './assets';

/** Etwas größer als in echt, sonst fände sie auf dem Handy niemand. */
const SIZE_M = 0.14;
const COLUMNS = 8;
const LIFT_M = 0.006;

/** Eine Karte aus einem Sammelbild auf ein Viereck legen. */
export const cutUv = (geometry: THREE.BufferGeometry, index: number, columns: number, rows: number): void => {
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const [col, row] = [index % columns, Math.floor(index / columns)];
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (col + uv.getX(i)) / columns, 1 - (row + 1 - uv.getY(i)) / rows);
};

/** Bierdeckel, die hier noch herumliegen. Sie glimmen leicht, damit man sie von der Seite sieht. */
export class BarFinds {
  readonly group = new THREE.Group();
  /** Einer ist eingesteckt. */
  onFind: (id: string) => void = () => undefined;
  private left: { find: Find; mesh: THREE.Mesh }[] = [];
  private readonly material = new THREE.MeshBasicMaterial({ color: '#d9c49a', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  private ms = 0;

  show(ids: readonly string[]): void {
    this.clear();
    if (ids.length === 0) return;
    if (!this.material.map) {
      void loadTexture('deckel/deckel.webp', { srgb: true }).then((map) => {
        if (!map) return;
        this.material.map = map;
        this.material.needsUpdate = true;
      });
    }
    const rows = Math.ceil(COASTERS.length / COLUMNS);
    this.left = FINDS.filter(({ id }) => ids.includes(id)).map((find) => {
      const geometry = new THREE.PlaneGeometry(SIZE_M, SIZE_M);
      cutUv(geometry, COASTERS.findIndex(({ id }) => id === find.id), COLUMNS, rows);
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(find.turn));
      mesh.position.set(find.at.x, find.at.y + LIFT_M, find.at.z);
      this.group.add(mesh);
      return { find, mesh };
    });
  }

  /** Wo sie noch liegen, zum Antippen. */
  get spots(): readonly Find[] {
    return this.left.map(({ find }) => find);
  }

  update(dtMs: number, player: Spot, calm: boolean): void {
    if (this.left.length === 0) return;
    this.ms += dtMs;
    // Aufleuchten alle paar Sekunden
    const wave = calm ? 0.35 : Math.max(Math.sin(this.ms / 520), 0) ** 3;
    this.material.color.setScalar(0.85 + 0.75 * wave);
    const near = this.left.find(({ find: { at } }) => Math.hypot(at.x - player.x, at.z - player.z) <= PICK_M);
    if (!near) return;
    this.left = this.left.filter((entry) => entry !== near);
    near.mesh.removeFromParent();
    near.mesh.geometry.dispose();
    this.onFind(near.find.id);
  }

  clear(): void {
    for (const { mesh } of this.left) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.left = [];
  }
}
