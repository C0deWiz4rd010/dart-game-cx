import * as THREE from 'three';
import { bandMaterials } from '../characters/band';
import { glassHold } from '../characters/reach';
import type { CharacterView } from '../characters/types';
import { loadGltf } from './assets';

const TIMEOUT_MS = 15_000;
/** Der Pokal ist 34 cm hoch, in den großen Händen der Figuren darf er größer sein. */
const SIZE = 1.3;
/** Hier am Knauf fasst die Hand zu, gemessen vom Fuß. */
const GRIP = 0.098;

let kit: Promise<THREE.Object3D | null> | null = null;
/** Modell aus `tools/blender/krone.py`. Es steht auf y = 0, seine Farben stecken in den Ecken. */
export const loadCrownCup = (): Promise<THREE.Object3D | null> =>
  (kit ??= loadGltf('room/kronenpokal.glb', TIMEOUT_MS).then((gltf) => {
    if (!gltf) return void (kit = null) as unknown as null;
    const materials = bandMaterials();
    // Gold soll auch in dunklen Räumen glänzen.
    materials.metall.emissive.set('#6b4208');
    materials.metall.emissiveIntensity = 0.5;
    gltf.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) node.material = materials[(node.material as THREE.Material).name.startsWith('metall') ? 'metall' : 'matt'];
    });
    return gltf.scene;
  }));

/** Wer Kronenmeister wird, nimmt den Pokal in die Hand und stemmt ihn in die Höhe. */
export class CrownLift {
  private cup: THREE.Object3D | null = null;
  private view: CharacterView | null = null;

  /** Nimmt den Pokal vor die Brust. Ist er noch nicht geladen, jubelt die Figur ohne ihn. */
  take(view: CharacterView): void {
    this.drop();
    this.view = view;
    this.lift(false);
    void loadCrownCup().then((source) => {
      const hand = view.root.getObjectByName('hand_R');
      if (!source || !hand || this.view !== view) return;
      const cup = source.clone();
      cup.scale.setScalar(SIZE);
      cup.position.copy(glassHold('R', view.spec.handScale)).add(new THREE.Vector3(0, 0, -GRIP * SIZE));
      cup.rotation.set(Math.PI / 2, 0, 0);
      cup.traverse((node) => void (node.frustumCulled = false));
      hand.add(cup);
      this.cup = cup;
    });
  }

  lift(high = true): void {
    const { view } = this;
    if (!view) return;
    const h = view.spec.height;
    view.reach({ side: 'R', touch: 'glass', of: 'body', at: high ? new THREE.Vector3(-0.2, h * 0.97, 0.2) : new THREE.Vector3(-0.1, h * 0.66, 0.32), along: new THREE.Vector3(0.35, high ? 0.25 : 0, 1), thumb: new THREE.Vector3(0, 1, 0), curl: 0.75 });
  }

  drop(): void {
    this.cup?.removeFromParent();
    this.cup = null;
    this.view?.reach(null);
    this.view = null;
  }
}
