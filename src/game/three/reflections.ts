import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Room } from './room';
import { BULL_WORLD } from './units';

/** Kantenlänge der Spiegelbilder. Beide gleich groß, sonst bräuchten Dart und Hand verschiedene Shader. */
const SIZE = 128;

/** Neutrales Umgebungslicht für alles aus Metall und Haut. */
export const studioLight = (renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget => {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const target = pmrem.fromScene(studio, 0.04, 0.1, 100, { size: SIZE });
  studio.dispose();
  pmrem.dispose();
  return target;
};

/** Was Dart und Draht an der Scheibe wirklich spiegeln: den Raum dahinter, seine Hauptlampe und sein Gegenlicht. Die gebackenen Bilder sind dafür zu dunkel, deshalb werden sie angehoben. */
export const roomLight = (renderer: THREE.WebGLRenderer, room: Room, light: { key: string; rim: string }): THREE.WebGLRenderTarget => {
  const scene = new THREE.Scene();
  const { parent } = room.group;
  const lamp = (colour: string, power: number, size: number, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, BULL_WORLD.y, 0.1);
    return mesh;
  };
  const lamps = [lamp(light.key, 26, 0.9, 0.7, 3.3, 1.7), lamp(light.rim, 9, 0.8, -2.2, 2, 1.6), lamp(light.key, 5, 1.2, 1.9, 1.6, 2.4)];
  scene.add(room.group, ...lamps);
  room.paint([2.4, 2.4, 2.4]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02, 0.05, 30, { size: SIZE, position: new THREE.Vector3(0, BULL_WORLD.y, 0.25) });
  pmrem.dispose();
  room.paint([1, 1, 1]);
  scene.remove(room.group);
  parent?.add(room.group);
  for (const { geometry, material } of lamps) {
    geometry.dispose();
    (material as THREE.Material).dispose();
  }
  return target;
};
