import * as THREE from 'three';
import { loadTexture } from './assets';

/** Bilder je Reihe im Bogen `spielhalle-schirme.png`, eine Reihe je Gerät. */
const FRAMES = 8;
const FRAME_MS = 190;
/** So viel schneller laufen die Bildschirme, während die Halle jubelt. */
const CHEER_SPEED = 2.4;

/** Alle Bildschirme der Spielhalle sind ein Netz mit einem Bild. Der Reihe nach rückt es eine Spalte weiter. */
export class ArcadeScreens {
  private ms = 0;
  private readonly map: THREE.Texture;

  private constructor(readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>, map: THREE.Texture) {
    this.map = map;
  }

  static async load(mesh: THREE.Object3D | undefined, timeoutMs: number): Promise<ArcadeScreens | null> {
    if (!(mesh instanceof THREE.Mesh)) return null;
    const map = await loadTexture('room/spielhalle-schirme.png', { srgb: true, timeoutMs });
    (mesh.material as THREE.Material).dispose();
    // Ohne Bild leuchten die Scheiben schlicht blau.
    mesh.material = new THREE.MeshBasicMaterial(map ? { map, toneMapped: false } : { color: '#27408f', toneMapped: false });
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    if (!map) return null;
    map.flipY = false;
    map.magFilter = THREE.NearestFilter;
    return new ArcadeScreens(mesh as ArcadeScreens['mesh'], map);
  }

  update(dtMs: number, cheer: number): void {
    this.ms = (this.ms + dtMs * (1 + (CHEER_SPEED - 1) * cheer)) % (FRAMES * FRAME_MS);
    this.map.offset.x = Math.floor(this.ms / FRAME_MS) / FRAMES;
  }
}
