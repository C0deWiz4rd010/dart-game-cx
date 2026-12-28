import * as THREE from 'three';
import { loadGltf, loadTexture } from './assets';

const TIMEOUT_MS = 12_000;

/** Teile aus `tools/blender/aushang.py`. Ihr Licht ist im Bild. */
export interface PressKit {
  /** Pressewand mit Lampen, gebaut um ihre Mitte, vorn ist +z. */
  board: THREE.Mesh;
  /** Pokal der Stadtmeisterschaft, 22 cm hoch, steht auf y = 0. */
  cup: THREE.Mesh;
}

let kit: Promise<PressKit | null> | null = null;

/** Wird einmal geladen und bleibt. Beide Orte, die es brauchen, teilen sich Netz und Bild. */
export const loadPressKit = (): Promise<PressKit | null> =>
  (kit ??= Promise.all([loadGltf('room/aushang.glb', TIMEOUT_MS), loadTexture('room/aushang.webp', { srgb: true, timeoutMs: TIMEOUT_MS })]).then(([gltf, map]) => {
    const part = (name: string): THREE.Mesh | null => {
      const node = gltf?.scene.getObjectByName(name);
      return node instanceof THREE.Mesh ? node : null;
    };
    const [board, cup] = [part('brett'), part('stadtpokal')];
    if (!map || !board || !cup) {
      map?.dispose();
      // Beim nächsten Mal noch einmal versuchen.
      kit = null;
      return null;
    }
    map.flipY = false;
    const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    for (const mesh of [board, cup]) {
      (mesh.material as THREE.Material).dispose();
      mesh.material = material;
    }
    return { board, cup };
  }));

export const loadCityCup = async (): Promise<THREE.Object3D | null> => (await loadPressKit())?.cup ?? null;
