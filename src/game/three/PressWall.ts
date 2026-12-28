import * as THREE from 'three';
import { PRESS } from '../bar/pressWall';
import { loadPressKit } from './pressKit';

export interface PressNotice {
  /** Ändert sich, sobald etwas anderes hängen soll. */
  key: string;
  w: number;
  h: number;
  paint(ink: CanvasRenderingContext2D): Promise<void>;
}

/** Kalles Pressewand: Zeitungsseiten und Fotos auf Kork. Sie hängt erst, wenn es etwas zu zeigen gibt. */
export class PressWall {
  readonly group = new THREE.Group();
  private sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private key = '';

  constructor() {
    this.group.position.set(PRESS.at.x, PRESS.at.y, PRESS.at.z);
    this.group.rotation.y = -Math.PI / 2;
    this.group.visible = false;
  }

  async show(notice: PressNotice | null): Promise<void> {
    this.group.visible = notice !== null && this.key === notice.key;
    if (!notice || this.group.visible) return;
    const { key, w, h, paint } = notice;
    this.key = key;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    const ink = canvas.getContext('2d');
    const kit = await loadPressKit();
    if (!kit || !ink) return void (this.key = '');
    await paint(ink);
    // Inzwischen kann schon das nächste bestellt sein.
    if (this.key !== key) return;
    this.sheet?.material.map?.dispose();
    this.sheet?.material.dispose();
    this.sheet?.geometry.dispose();
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(PRESS.sheet.w, PRESS.sheet.h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, color: '#f2e2c6' }));
    this.sheet.position.set(0, -0.015, 0.012);
    this.group.clear();
    this.group.add(kit.board, this.sheet);
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }
}
