import * as THREE from 'three';
import { loadGltf, loadTexture } from './assets';
import { OCHE_Z } from './units';

const TIMEOUT_MS = 10000;
/** Zwei fertig beleuchtete Bilder: die Wand mit der Scheibe und alles hinter der Wurflinie. */
const ATLASES = ['wand', 'raum'] as const;

export interface Room {
  readonly group: THREE.Group;
  readonly isFallback: boolean;
  dispose(): void;
}

/** Schlichter Ersatzraum: Rückwand, Boden und eine warme Theke als Farbverlauf. */
const createFallbackRoom = (): Room => {
  const group = new THREE.Group();
  const panel = (w: number, h: number, bottom: string, top: string): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> => {
    const geometry = new THREE.PlaneGeometry(w, h);
    const [a, b] = [new THREE.Color(top), new THREE.Color(bottom)];
    geometry.setAttribute('color', new THREE.Float32BufferAttribute([...a.toArray(), ...a.toArray(), ...b.toArray(), ...b.toArray()], 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    group.add(mesh);
    return mesh;
  };
  const wall = panel(9, 3, '#0d1a18', '#16302a');
  wall.position.set(0, 1.5, -0.05);
  const back = panel(9, 3, '#24150c', '#142a25');
  back.position.set(0, 1.5, 6.4);
  back.rotation.y = Math.PI;
  const bar = panel(7, 1.1, '#1a0f08', '#4b2a16');
  bar.position.set(0, 0.55, 4.9);
  bar.rotation.y = Math.PI;
  const floor = panel(9, 6.6, '#1c120b', '#120c08');
  floor.position.set(0, 0, 3.2);
  floor.rotation.x = -Math.PI / 2;
  return { group, isFallback: true, dispose: () => disposeGroup(group) };
};

const disposeGroup = (group: THREE.Group): void => {
  group.removeFromParent();
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const material = child.material as THREE.MeshBasicMaterial;
    material.map?.dispose();
    material.dispose();
    (child.geometry as THREE.BufferGeometry).dispose();
  });
};

/** Weicher Schatten unter den Füßen des Gegners. */
export const createFootShadow = (): THREE.Mesh => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ink = canvas.getContext('2d');
  if (ink) {
    const fade = ink.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    fade.addColorStop(0, 'rgba(0,0,0,0.75)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ink.fillStyle = fade;
    ink.fillRect(0, 0, size, size);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.008, OCHE_Z + 0.12);
  return mesh;
};

/** Lädt die Kneipe. Das Licht steckt schon in den Bildern, deshalb kostet der ganze Raum nur zwei Zeichenaufrufe. */
export const loadRoom = async (id: string): Promise<Room> => {
  const [gltf, ...maps] = await Promise.all([
    loadGltf(`room/${id}.glb`, TIMEOUT_MS),
    ...ATLASES.map((atlas) => loadTexture(`room/${id}-${atlas}.webp`, { srgb: true }))
  ]);
  if (!gltf || maps.some((map) => map === null)) {
    maps.forEach((map) => map?.dispose());
    return createFallbackRoom();
  }
  const group = new THREE.Group();
  ATLASES.forEach((atlas, i) => {
    const mesh = gltf.scene.getObjectByName(atlas);
    const map = maps[i] as THREE.Texture;
    map.flipY = false;
    if (!(mesh instanceof THREE.Mesh)) return map.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  });
  return { group, isFallback: false, dispose: () => disposeGroup(group) };
};
