import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MEDALS } from '../album/medals';
import { loadTexture } from './assets';
import { cutUv } from './BarFinds';

/** Hängt an der linken Wand über dem Plakat neben den Pokalen, Vorderseite nach +x. */
const AT = { x: -4.342, y: 1.8, z: 3.78 };
const [W, H, DEEP] = [0.94, 1.06, 0.07];
const RAIL = 0.055;
const COLUMNS = 8;
/** Seitenverhältnis eines Ordens im Sammelbild. */
const TALL = 144 / 112;
const MOST_W = 0.2;

/** Vitrine mit den eigenen Orden. Je mehr es sind, desto enger hängen sie. */
export class MedalCase {
  readonly group = new THREE.Group();
  private readonly medals = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.08, color: '#e6d9c4' }));
  private key = '';

  constructor() {
    const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const back = new THREE.Mesh(box(W, H, 0.012, 0, 0, 0.004), new THREE.MeshStandardMaterial({ color: '#3a0f16', roughness: 0.95, emissive: '#2a070d', emissiveIntensity: 0.8 }));
    const frame = new THREE.Mesh(
      mergeGeometries([box(W + RAIL * 2, RAIL, DEEP, 0, H / 2 + RAIL / 2, DEEP / 2), box(W + RAIL * 2, RAIL, DEEP, 0, -H / 2 - RAIL / 2, DEEP / 2), box(RAIL, H, DEEP, -W / 2 - RAIL / 2, 0, DEEP / 2), box(RAIL, H, DEEP, W / 2 + RAIL / 2, 0, DEEP / 2)]),
      new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.5, emissive: '#3a1d0a', emissiveIntensity: 0.7 })
    );
    const line = new THREE.Mesh(
      mergeGeometries([box(W, 0.008, 0.006, 0, H / 2 - 0.004, DEEP), box(W, 0.008, 0.006, 0, 0.004 - H / 2, DEEP), box(0.008, H, 0.006, 0.004 - W / 2, 0, DEEP), box(0.008, H, 0.006, W / 2 - 0.004, 0, DEEP)]),
      new THREE.MeshBasicMaterial({ color: '#c9983c' })
    );
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, 0, DEEP - 0.01), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    glass.renderOrder = 2;
    this.medals.position.z = 0.03;
    this.medals.renderOrder = 1;
    this.group.add(back, frame, line, this.medals, glass);
    this.group.position.set(AT.x, AT.y, AT.z);
    this.group.rotation.y = Math.PI / 2;
    this.group.visible = false;
  }

  /** Ohne Orden bleibt das alte Plakat zu sehen. */
  show(ids: readonly string[]): void {
    this.group.visible = ids.length > 0;
    const key = ids.join();
    if (ids.length === 0 || key === this.key) return;
    this.key = key;
    const { material } = this.medals;
    if (!material.map) {
      void loadTexture('orden/orden.webp', { srgb: true }).then((map) => {
        if (!map) return;
        material.map = map;
        material.needsUpdate = true;
      });
    }
    // Die Spaltenzahl, bei der die Orden am größten sind, wenige hängen in einer Reihe
    const size = (cols: number): number => Math.min(W / cols, H / Math.ceil(ids.length / cols) / TALL, MOST_W);
    const cols = Array.from({ length: ids.length }, (_, i) => i + 1).reduce((best, n) => (size(n) > size(best) + 1e-6 || n <= 4 ? n : best), 1);
    const lines = Math.ceil(ids.length / cols);
    const cell = { w: W / cols, h: H / lines };
    const w = size(cols) * 0.92;
    const sheetRows = Math.ceil(MEDALS.length / COLUMNS);
    this.medals.geometry.dispose();
    this.medals.geometry = mergeGeometries(
      ids.map((id, i) => {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, ids.length - row * cols);
        const plane = new THREE.PlaneGeometry(w, w * TALL);
        cutUv(plane, MEDALS.findIndex((medal) => medal.id === id), COLUMNS, sheetRows);
        return plane.translate(((i % cols) - (inRow - 1) / 2) * cell.w, H / 2 - (row + 0.5) * cell.h, 0);
      })
    );
  }
}
