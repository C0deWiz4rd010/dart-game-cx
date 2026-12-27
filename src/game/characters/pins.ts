import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { medalById, type Medal } from '../album/medals';
import { loadGltf } from '../three/assets';
import { GROUP, METAL } from '../three/medalModel';
import { bandMaterials } from './band';

const TIMEOUT_MS = 15_000;
/** Durchmesser eines Ordens an der Brust in Metern, für eine Figur mit gewöhnlichem Hals. Etwas größer als echt, sonst sähe man ihn im Match nicht. */
const SIZE = 0.062;
/** Abstand der Orden nebeneinander. Die Scheiben überlappen leicht, wie an einer Ordensspange. */
const APART = 0.047;
/** Mitte der Reihe neben dem Brustbein und Oberkante der Bänder über dem Brustgelenk. */
const SIDE = 0.08;
const TOP = 0.18;
/** So weit ist es bei der Grundfigur vom Brustgelenk zum Hals. */
const NECK = 0.24;
/** Höhe des Bands über der Mitte der Scheibe, in Durchmessern. */
const RIBBON = 1.2;
const OUT_M = 0.002;
/** Die Figuren stehen in hellem Licht, ihre Stoffe schlucken davon viel. Ohne diese Dämpfung sähen die Farben ausgewaschen aus. */
const TONE = { metall: 0.62, matt: 0.34 } as const;
const TORSO = new Set(['chest', 'spine', 'neck', 'clavicle_L', 'clavicle_R']);

type Parts = Map<string, THREE.BufferGeometry>;
let kit: Promise<Parts | null> | null = null;
/** Vereinfachte Bauteile, gebaut von `tools/blender/orden.py`. Ohne Datei bleibt die Brust leer, und das nächste Mal kommt ein neuer Versuch. */
const loadKit = (): Promise<Parts | null> =>
  (kit ??= loadGltf('orden/orden-klein.glb', TIMEOUT_MS).then((file) => {
    if (!file) return void (kit = null) as unknown as null;
    const parts: Parts = new Map();
    file.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) parts.set(node.name, node.geometry as THREE.BufferGeometry);
    });
    return parts;
  }));

const painted = (source: THREE.BufferGeometry | undefined, colour: string, tone: number): THREE.BufferGeometry[] => {
  if (!source) return [];
  const flat = source.index ? source.toNonIndexed() : source.clone();
  const count = flat.getAttribute('position').count;
  const { r, g, b } = new THREE.Color(colour).multiplyScalar(tone);
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) geometry.setAttribute(name, flat.getAttribute(name));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  return [geometry];
};

/** Dreht jedes Dreieck um. Linkshänder sind gespiegelte Figuren: Der Orden wird vorher noch einmal gespiegelt, damit die Zahlen darauf lesbar bleiben. */
const turned = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  for (const name of ['position', 'normal', 'color']) {
    const { array } = geometry.getAttribute(name);
    for (let i = 0; i < array.length; i += 9) {
      for (let k = 3; k < 6; k += 1) [array[i + k], array[i + k + 3]] = [array[i + k + 3], array[i + k]];
    }
  }
  return geometry;
};

/** Ein Orden als Metall und Stoff, Mitte der Scheibe im Ursprung. */
const pieces = (parts: Parts, { metal, group, motif }: Medal): Record<'metall' | 'matt', THREE.BufferGeometry[]> => {
  const [rim, glaze, band, stripe] = GROUP[group];
  const [shine] = METAL[metal];
  return {
    metall: [`rand-${rim}`, `motiv-${motif}`, ...(metal === 'platin' ? ['perlen'] : [])].flatMap((name) => painted(parts.get(name), shine, TONE.metall)),
    matt: [...painted(parts.get('emaille'), glaze, TONE.matt), ...painted(parts.get('band'), band, TONE.matt), ...painted(parts.get('streif'), stripe, TONE.matt)]
  };
};

/** Achsen der Brust in den Maßen ihres eigenen Knochens: zur linken Schulter, zum Hals und nach vorn. */
interface Frame {
  side: THREE.Vector3;
  up: THREE.Vector3;
  front: THREE.Vector3;
  scale: number;
}

const frameOf = (chest: THREE.Object3D, root: THREE.Object3D): Frame | null => {
  const [neck, left, right] = ['neck', 'clavicle_L', 'clavicle_R'].map((name) => root.getObjectByName(name) ?? null);
  if (!neck || !left || !right || neck.parent !== chest) return null;
  const up = neck.position.clone();
  const scale = up.length() / NECK;
  up.normalize();
  const side = left.position.clone().sub(right.position);
  side.addScaledVector(up, -side.dot(up)).normalize();
  return { side, up, front: side.clone().cross(up), scale };
};

/** Dreiecke des Oberkörpers in den Maßen der Brust, als (seitlich, hoch, vorn). Arme und Haare zählen nicht mit. */
const torsoOf = (root: THREE.Object3D, chest: THREE.Object3D, { side, up, front }: Frame): Float32Array => {
  root.updateWorldMatrix(true, true);
  const toChest = chest.matrixWorld.clone().invert();
  const out: number[] = [];
  const at = new THREE.Vector3();
  root.traverse((node) => {
    if (!(node instanceof THREE.SkinnedMesh)) return;
    const { index } = node.geometry as THREE.BufferGeometry;
    const bones = node.geometry.getAttribute('skinIndex') as THREE.BufferAttribute;
    const weights = node.geometry.getAttribute('skinWeight') as THREE.BufferAttribute;
    const count = node.geometry.getAttribute('position').count;
    node.skeleton.update();
    const move = toChest.clone().multiply(node.matrixWorld);
    const spots = new Float32Array(count * 3).fill(NaN);
    for (let i = 0; i < count; i += 1) {
      let [best, most] = [0, -1];
      for (let k = 0; k < 4; k += 1) if (weights.getComponent(i, k) > most) [best, most] = [bones.getComponent(i, k), weights.getComponent(i, k)];
      if (!TORSO.has(node.skeleton.bones[best]?.name ?? '')) continue;
      node.getVertexPosition(i, at).applyMatrix4(move);
      spots.set([at.dot(side), at.dot(up), at.dot(front)], i * 3);
    }
    const corners = index?.count ?? count;
    for (let i = 0; i < corners; i += 3) {
      const three = [0, 1, 2].flatMap((k) => {
        const v = (index ? index.getX(i + k) : i + k) * 3;
        return [spots[v], spots[v + 1], spots[v + 2]];
      });
      if (!three.some(Number.isNaN)) out.push(...three);
    }
  });
  return new Float32Array(out);
};

/** Wie weit vorn die Kleidung an dieser Stelle liegt. */
const depthAt = (torso: Float32Array, x: number, y: number): number | null => {
  let most: number | null = null;
  for (let i = 0; i < torso.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = torso.subarray(i, i + 9);
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-12) continue;
    const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
    const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const z = az + u * (bz - az) + v * (cz - az);
    if (most === null || z > most) most = z;
  }
  return most;
};

/** Bis zu drei Orden auf der linken Brust. Alle zusammen sind zwei Netze. */
export class Pins {
  private wanted = '';
  private worn: THREE.Mesh[] = [];
  private closed = false;

  constructor(private readonly root: THREE.Object3D) {}

  async wear(ids: readonly string[]): Promise<void> {
    const key = ids.join();
    if (this.closed || this.wanted === key) return;
    this.wanted = key;
    const parts = ids.length > 0 ? await loadKit() : null;
    // Inzwischen kann etwas anderes angesteckt oder die Figur weg sein.
    if (this.closed || this.wanted !== key) return;
    this.strip();
    const chest = this.root.getObjectByName('chest');
    const frame = chest && frameOf(chest, this.root);
    if (!parts || !chest || !frame) return void (ids.length > 0 && (this.wanted = ''));
    const torso = torsoOf(this.root, chest, frame);
    const mirror = this.root.scale.x < 0 ? -1 : 1;
    const all: Record<'metall' | 'matt', THREE.BufferGeometry[]> = { metall: [], matt: [] };
    const medals = ids.map(medalById).filter((medal): medal is Medal => medal !== null);
    medals.forEach((medal, i) => {
      const place = this.placeOf(torso, frame, i - (medals.length - 1) / 2, i, mirror);
      for (const [kind, list] of Object.entries(pieces(parts, medal)) as ['metall' | 'matt', THREE.BufferGeometry[]][]) all[kind].push(...list.map((geometry) => (mirror < 0 ? turned(geometry.applyMatrix4(place)) : geometry.applyMatrix4(place))));
    });
    const materials = bandMaterials();
    for (const kind of ['metall', 'matt'] as const) {
      if (all[kind].length === 0) continue;
      const mesh = new THREE.Mesh(mergeGeometries(all[kind]), materials[kind]);
      all[kind].forEach((geometry) => geometry.dispose());
      mesh.frustumCulled = false;
      chest.add(mesh);
      this.worn.push(mesh);
    }
  }

  dispose(): void {
    this.closed = true;
    this.strip();
  }

  /** Lage eines Ordens. Er hängt an der Oberkante des Bands und liegt mit der Scheibe auf dem Stoff. */
  private placeOf(torso: Float32Array, { side, up, front, scale }: Frame, slot: number, layer: number, mirror: 1 | -1): THREE.Matrix4 {
    const size = SIZE * scale;
    const x = mirror * (SIDE + slot * APART) * scale;
    const top = TOP * scale;
    const low = top - RIBBON * size;
    const fallback = 0.1 * scale;
    // Kragen und Träger stehen vor, das Band läuft darüber.
    const under = [0, 0.3, 0.6, 0.85].flatMap((t) => [-0.16, 0.16].map((a) => depthAt(torso, x + a * size, top - t * (top - low)) ?? -1));
    const upper = Math.max(...under) < 0 ? fallback : Math.max(...under);
    // Rund um die Scheibe zählt die am weitesten vorn liegende Stelle, sonst schnitte der Rand in den Stoff.
    const disc = Math.max(...[[0, 0], [-0.4, 0], [0.4, 0], [0, -0.45], [0, 0.45]].map(([a, b]) => depthAt(torso, x + a * size, low + b * size) ?? -1));
    const lower = disc < 0 ? upper : disc;
    const lean = new THREE.Vector3(0, top - low, upper - lower).normalize();
    // Zur Schulter hin dreht sich die Brust weg, der Orden dreht halb mit.
    const [inner, outer] = [depthAt(torso, x - 0.4 * size, low) ?? lower, depthAt(torso, x + 0.4 * size, low) ?? lower];
    const across = new THREE.Vector3(0.8 * size, 0, 0.5 * (outer - inner)).normalize();
    const toWorld = ({ x: a, y: b, z: c }: THREE.Vector3): THREE.Vector3 => new THREE.Vector3().addScaledVector(side, a).addScaledVector(up, b).addScaledVector(front, c);
    const normal = across.clone().cross(lean).normalize();
    const upright = normal.clone().cross(across).normalize();
    const at = toWorld(new THREE.Vector3(x, low, lower + 0.05 * size + OUT_M + layer * 0.03 * size));
    return new THREE.Matrix4().makeBasis(toWorld(across), toWorld(upright), toWorld(normal)).scale(new THREE.Vector3(mirror * size, size, size)).setPosition(at);
  }

  private strip(): void {
    const materials = new Set<THREE.Material>();
    for (const mesh of this.worn) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      materials.add(mesh.material as THREE.Material);
    }
    materials.forEach((material) => material.dispose());
    this.worn = [];
  }
}
