import * as THREE from 'three';
import type { BandId } from '../rpg/road';
import { loadGltf } from '../three/assets';

const TIMEOUT_MS = 15_000;
/** So weit hinter dem Handgelenk sitzt das Band. Weiter hinten steckte es im Ärmel. */
const BACK_M = 0;
/** Das Handgelenk ist zum kleinen Finger hin etwas dicker. */
const SIDE_M = -0.002;
/** Diese Farbe im Schweißband ist der Streifen, er bekommt die Farbe des Trikots. */
const STRIPE = new THREE.Color('#d7352c');

/** Beide Werkstoffe teilen sich einen Shader, nur Glanz und Metall sind verschieden. */
export const bandMaterials = (): Record<'matt' | 'metall', THREE.MeshStandardMaterial> => ({
  matt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }),
  metall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55 })
});

let kit: Promise<THREE.Object3D | null> | null = null;
/** Alle sechs liegen in einer kleinen Datei. Fehlt sie, bleibt das Handgelenk bloß, und das nächste Mal kommt ein neuer Versuch. */
const loadKit = (): Promise<THREE.Object3D | null> =>
  (kit ??= loadGltf('baender/baender.glb', TIMEOUT_MS).then((gltf) => {
    if (!gltf) return void (kit = null) as unknown as null;
    const materials = bandMaterials();
    gltf.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) node.material = materials[(node.material as THREE.Material).name.startsWith('metall') ? 'metall' : 'matt'];
    });
    return gltf.scene;
  }));

const dyed = (source: THREE.BufferGeometry, colour: string): THREE.BufferGeometry => {
  const geometry = source.clone();
  const colours = geometry.getAttribute('color') as THREE.BufferAttribute;
  const to = new THREE.Color(colour);
  for (let i = 0; i < colours.count; i += 1) {
    if (Math.abs(colours.getX(i) - STRIPE.r) + Math.abs(colours.getY(i) - STRIPE.g) + Math.abs(colours.getZ(i) - STRIPE.b) < 0.05) colours.setXYZ(i, to.r, to.g, to.b);
  }
  return geometry;
};

/** Lage am Unterarm: Y zur Hand, X zum Daumen, −Z zum Handrücken. Gerechnet aus den Gelenken, die sich nur drehen, nie verschieben. */
const place = (band: THREE.Object3D, root: THREE.Object3D): THREE.Object3D | null => {
  const [fore, hand, index, last] = ['foreArmTwist_R', 'hand_R', 'index_1_R', 'pinky_1_R'].map((name) => root.getObjectByName(name) ?? null);
  const outer = last ?? root.getObjectByName('ringPinky_1_R');
  if (!fore || !hand || !index || !outer) return null;
  const along = hand.position.clone().normalize();
  const side = index.position.clone().sub(outer.position);
  side.addScaledVector(along, -side.dot(along)).normalize();
  band.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, along, side.clone().cross(along)));
  band.position.copy(hand.position).addScaledVector(along, -BACK_M).addScaledVector(side, SIDE_M);
  return fore;
};

/** Ein Handgelenk, an dem höchstens ein Band sitzt. */
export class Wrist {
  private wanted: string | null = null;
  private worn: THREE.Object3D | null = null;
  private own: THREE.BufferGeometry[] = [];

  constructor(private readonly root: THREE.Object3D) {}

  async wear(id: BandId | null, shirt = '#d7352c'): Promise<void> {
    const key = id && (id === 'schweiss' ? `${id}|${shirt}` : id);
    if (this.wanted === key) return;
    this.wanted = key;
    const parts = id ? await loadKit() : null;
    // Inzwischen kann ein anderes angelegt oder die Figur weg sein.
    if (this.wanted !== key) return;
    this.strip();
    const source = id && parts?.getObjectByName(id);
    if (!source) return void (id && (this.wanted = null));
    const band = source.clone();
    if (id === 'schweiss') {
      band.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        node.geometry = dyed(node.geometry as THREE.BufferGeometry, shirt);
        this.own.push(node.geometry as THREE.BufferGeometry);
      });
    }
    band.traverse((node) => void (node.frustumCulled = false));
    place(band, this.root)?.add(band);
    this.worn = band;
  }

  dispose(): void {
    this.wanted = '';
    this.strip();
  }

  private strip(): void {
    this.worn?.removeFromParent();
    this.worn = null;
    this.own.forEach((geometry) => geometry.dispose());
    this.own = [];
  }
}
