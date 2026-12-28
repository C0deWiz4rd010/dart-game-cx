import * as THREE from 'three';

/** Raum, den die Plane in der Spielhalle einnimmt. Die Leuchtleisten und Streifen an der Wand dahinter gehören nicht dazu. */
const SPOT = new THREE.Box3(new THREE.Vector3(0.99, 0.004, -0.2), new THREE.Vector3(2.01, 2.6, 0.45));
/** Platz des zweiten Automaten. */
export const NEXT_X = 1.5;
const PULL_MS = 1100;

/** Zerlegt ein Netz in Plane und Rest. Die Bilder des Raums sind gebacken, deshalb bleibt beides im selben Atlas. */
const splitIndex = (geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, wallZ: number): { tarp: number[]; rest: number[] } => {
  const { index } = geometry;
  const position = geometry.getAttribute('position');
  const [tarp, rest]: number[][] = [[], []];
  if (!index) return { tarp, rest };
  const p = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    let front = -9;
    const inside = corners.every((at) => {
      p.fromBufferAttribute(position, at).applyMatrix4(matrix);
      front = Math.max(front, p.z);
      return SPOT.containsPoint(p);
    });
    (inside && front > wallZ + 0.024 ? tarp : rest).push(...corners);
  }
  return { tarp, rest };
};

/** Die Plane über dem zweiten Automaten. Sie steckt im gebackenen Raum und lässt sich hier herausnehmen und wegziehen. */
export class Tarp {
  private readonly cloth: THREE.Mesh | null = null;
  private age = -1;

  constructor(room: THREE.Group, wallZ: number) {
    for (const mesh of [...room.children]) {
      if (!(mesh instanceof THREE.Mesh)) continue;
      const geometry = mesh.geometry as THREE.BufferGeometry;
      const { tarp, rest } = splitIndex(geometry, mesh.matrix, wallZ);
      if (tarp.length < 60) continue;
      const cut = new THREE.BufferGeometry();
      for (const name of Object.keys(geometry.attributes)) cut.setAttribute(name, geometry.getAttribute(name));
      cut.setIndex(tarp);
      geometry.setIndex(rest);
      const cloth = new THREE.Mesh(cut, mesh.material as THREE.Material);
      cloth.matrixAutoUpdate = false;
      cloth.userData.base = mesh.matrix.clone();
      cloth.matrix.copy(mesh.matrix);
      room.add(cloth);
      this.cloth = cloth;
    }
  }

  set visible(on: boolean) {
    if (this.cloth && this.age < 0) this.cloth.visible = on;
  }

  get isPulling(): boolean {
    return this.age >= 0;
  }

  /** Weg damit: Der Stoff bläht sich auf, fliegt nach vorn und sackt zusammen. */
  pull(): void {
    if (!this.cloth) return;
    this.cloth.visible = true;
    this.age = 0;
  }

  update(dtMs: number): void {
    const { cloth } = this;
    if (!cloth || this.age < 0) return;
    this.age += dtMs;
    const u = Math.min(this.age / PULL_MS, 1);
    const [up, away] = [Math.sin(Math.min(u * 1.6, 1) * Math.PI) * 0.35, u ** 2 * 1.5];
    const squash = Math.max(0.03, 1 - u ** 2.4);
    const move = new THREE.Matrix4()
      .makeTranslation(NEXT_X + away * 0.7, up, away)
      .multiply(new THREE.Matrix4().makeRotationZ(-0.9 * u ** 2))
      .multiply(new THREE.Matrix4().makeScale(1 + 0.25 * Math.sin(u * Math.PI), squash, 1 + 0.5 * u))
      .multiply(new THREE.Matrix4().makeTranslation(-NEXT_X, 0, 0));
    cloth.matrix.copy(move).multiply(cloth.userData.base as THREE.Matrix4);
    if (u < 1) return;
    cloth.visible = false;
    cloth.matrix.copy(cloth.userData.base as THREE.Matrix4);
    this.age = -1;
  }
}
