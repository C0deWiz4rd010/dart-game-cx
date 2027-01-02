import * as THREE from 'three';
import { COASTERS } from '../album/coasters';
import { FINDS, GLINT_M, PICK_M, type Find } from '../bar/finds';
import type { Spot } from '../bar/floor';
import { clueKey, type Clue } from '../tale/clues';
import { loadTexture, shrink } from './assets';

/** Etwas größer als in echt, sonst fände sie auf dem Handy niemand. */
const SIZE_M = 0.14;
const COLUMNS = 8;
const LIFT_M = 0.006;
/** Eine Spur der Geschichte ist größer und blitzt schon von weitem. */
const CLUE = { size: 0.27, glint: 6 } as const;
/** So lange wandert er in die Hand. */
const TAKE_MS = 420;
const HAND_M = 1.15;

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
  /** Farben der Spuren, jede mit eigenem Bild. */
  private readonly clueInks = new Set<THREE.MeshBasicMaterial>();
  /** Der gerade aufgehobene. */
  private taking: { find: Find; mesh: THREE.Mesh; to: Spot; ms: number } | null = null;

  show(ids: readonly string[], clues: readonly Clue[] = []): void {
    this.clear();
    this.left = clues.map((clue) => this.layClue(clue));
    if (ids.length === 0) return;
    if (!this.material.map) {
      // Sie liegen klein auf den Tischen, da reicht das halbe Bild.
      void loadTexture('deckel/deckel.webp', { srgb: true }).then((sheet) => {
        const map = shrink(sheet, 0.5);
        if (!map) return;
        this.material.map = map;
        this.material.needsUpdate = true;
      });
    }
    const rows = Math.ceil(COASTERS.length / COLUMNS);
    this.left.push(...FINDS.filter(({ id }) => ids.includes(id)).map((find) => {
      const geometry = new THREE.PlaneGeometry(SIZE_M, SIZE_M);
      cutUv(geometry, COASTERS.findIndex(({ id }) => id === find.id), COLUMNS, rows);
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(find.turn));
      mesh.position.set(find.at.x, find.at.y + LIFT_M, find.at.z);
      this.group.add(mesh);
      return { find, mesh };
    }));
  }

  /** Liegt flach wie ein Bierdeckel, hat aber ein eigenes Bild. */
  private layClue(clue: Clue): { find: Find; mesh: THREE.Mesh } {
    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    void loadTexture(`ui/${clue.show}.webp`, { srgb: true }).then((map) => {
      if (!map) return;
      // Inzwischen kann man gegangen sein.
      if (!this.clueInks.has(material)) return map.dispose();
      Object.assign(material, { map, opacity: 1, needsUpdate: true });
    });
    this.clueInks.add(material);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CLUE.size, CLUE.size), material);
    mesh.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(clue.turn));
    mesh.position.set(clue.at.x, clue.at.y + LIFT_M, clue.at.z);
    this.group.add(mesh);
    return { find: { id: clueKey(clue), site: clue.site, at: clue.at, turn: clue.turn }, mesh };
  }

  /** Wo die Spur liegt, um hingeführt zu werden. */
  get clue(): Spot | null {
    return this.left.find(({ mesh }) => mesh.material !== this.material)?.find.at ?? null;
  }

  /** Wo sie noch liegen, zum Antippen. */
  get spots(): readonly Find[] {
    return this.left.map(({ find }) => find);
  }

  update(dtMs: number, player: Spot, calm: boolean): void {
    this.lift(dtMs, calm);
    if (this.left.length === 0) return;
    this.ms += dtMs;
    // Aufleuchten alle paar Sekunden, aber nur für den, der in der Nähe sucht.
    const shine = (isClose: boolean): number => 0.85 + 0.75 * (!isClose ? 0 : calm ? 0.35 : Math.max(Math.sin(this.ms / 520), 0) ** 3);
    const far = ({ find: { at } }: { find: Find }): number => Math.hypot(at.x - player.x, at.z - player.z);
    this.material.color.setScalar(shine(this.left.some((entry) => entry.mesh.material === this.material && far(entry) <= GLINT_M)));
    for (const entry of this.left) if (entry.mesh.material !== this.material) (entry.mesh.material as THREE.MeshBasicMaterial).color.setScalar(shine(far(entry) <= CLUE.glint));
  }

  /** Der Bierdeckel, vor dem man steht. */
  near(player: Spot): Find | null {
    const far = ({ find: { at } }: { find: Find }): number => Math.hypot(at.x - player.x, at.z - player.z);
    const [first] = this.left.filter((entry) => far(entry) <= PICK_M).sort((a, b) => far(a) - far(b));
    return this.taking ? null : (first?.find ?? null);
  }

  /** Hebt ihn auf. Eingesteckt ist er, sobald er in der Hand ist. */
  take(player: Spot): Find | null {
    const find = this.near(player);
    const entry = this.left.find((other) => other.find === find);
    if (!entry) return null;
    this.left = this.left.filter((other) => other !== entry);
    this.taking = { ...entry, to: { ...player }, ms: 0 };
    return entry.find;
  }

  private lift(dtMs: number, calm: boolean): void {
    const { taking } = this;
    if (!taking) return;
    taking.ms += calm ? TAKE_MS : dtMs;
    const share = Math.min(taking.ms / TAKE_MS, 1);
    const { find: { id, at }, mesh, to } = taking;
    const k = share * share * (3 - 2 * share);
    mesh.position.set(at.x + (to.x - at.x) * 0.6 * k, at.y + LIFT_M + (HAND_M - at.y) * k, at.z + (to.z - at.z) * 0.6 * k);
    mesh.scale.setScalar(1 - 0.5 * k);
    if (share < 1) return;
    this.drop();
    this.onFind(id);
  }

  private drop(): void {
    this.taking?.mesh.removeFromParent();
    this.taking?.mesh.geometry.dispose();
    this.taking = null;
  }

  clear(): void {
    this.drop();
    for (const { mesh } of this.left) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.left = [];
    for (const ink of this.clueInks) {
      ink.map?.dispose();
      ink.dispose();
    }
    this.clueInks.clear();
  }
}
