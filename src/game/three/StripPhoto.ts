import * as THREE from 'three';
import { isStock, lookKey, type DressedSet } from '../rpg/gear';
import { assetUrl } from './assets';
import type { DartModelCache } from './dartFactory';

/** Maße und Haltung wie die in Blender gebackenen Bilder der Wurfleiste. */
const [WIDE, HIGH] = [224, 96];
const THICK = 1.75;
const TILT = (7 * Math.PI) / 180;

/** Umgebaute und selbst bedruckte Darts haben kein fertiges Bild. Dieses hier fotografiert sie einmal in einer Ecke der Leinwand. */
export class StripPhoto {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
  private readonly holder = new THREE.Group();
  private wanted = '';
  private photo: { key: string; url: string } | null = null;
  onReady: () => void = () => undefined;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly darts: DartModelCache) {
    // Dieselben Lampen wie beim eigenen Arm, sonst bräuchte es neue Shader.
    const key = new THREE.DirectionalLight('#fff4e0', 3.2);
    const rim = new THREE.DirectionalLight('#ffe2b8', 1.6);
    key.position.set(-0.4, 1, 0.9);
    rim.position.set(0.8, 0.3, 0.6);
    this.scene.add(key, rim, new THREE.HemisphereLight('#fff6e6', '#8a7258', 1.5), this.holder);
    this.holder.rotation.z = TILT;
    this.camera.position.set(0, 0, 1);
  }

  /** Adresse des Bilds. Solange das eigene noch fehlt, ist es das Set, wie es gebaut wurde. */
  of(set: DressedSet, environment: THREE.Texture | null): string {
    const stock = assetUrl(`dart/${set.id}-leiste.webp`);
    if (isStock(set)) return stock;
    const key = lookKey(set);
    if (this.photo?.key === key) return this.photo.url;
    if (this.wanted !== key) {
      this.wanted = key;
      void this.take(set, key, environment);
    }
    return stock;
  }

  private async take(set: DressedSet, key: string, environment: THREE.Texture | null): Promise<void> {
    const view = this.darts.acquire(set, 'hand');
    await view.ready;
    const url = this.wanted === key ? this.shoot(view.root, environment) : null;
    view.release();
    if (!url) return;
    this.photo = { key, url };
    this.onReady();
  }

  private shoot(dart: THREE.Group, environment: THREE.Texture | null): string | null {
    const pen = document.createElement('canvas').getContext('2d');
    const { renderer, camera, holder, scene } = this;
    const { domElement } = renderer;
    if (!pen || domElement.width < WIDE || domElement.height < HIGH) return null;
    const box = new THREE.Box3().setFromObject(dart);
    const length = box.max.z - box.min.z;
    dart.rotation.set(0, Math.PI / 2, 0);
    dart.position.x = -(box.max.z + box.min.z) / 2;
    const thick = new THREE.Group();
    thick.scale.set(1, THICK, THICK);
    // Etwas gerollt zeigt der Flight zwei Flügel statt einer Kante.
    const roll = new THREE.Group();
    roll.rotation.x = 0.35;
    roll.add(dart);
    thick.add(roll);
    holder.add(thick);
    scene.environment = environment;
    scene.environmentIntensity = 0.8;
    const half = (length * 1.04) / 2;
    [camera.left, camera.right, camera.top, camera.bottom] = [-half, half, (half * HIGH) / WIDE, (-half * HIGH) / WIDE];
    camera.updateProjectionMatrix();

    const ratio = renderer.getPixelRatio();
    const size = renderer.getSize(new THREE.Vector2());
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, WIDE / ratio, HIGH / ratio);
    renderer.setViewport(0, 0, WIDE / ratio, HIGH / ratio);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    [pen.canvas.width, pen.canvas.height] = [WIDE, HIGH];
    pen.drawImage(domElement, 0, domElement.height - HIGH, WIDE, HIGH, 0, 0, WIDE, HIGH);
    holder.clear();
    return pen.canvas.toDataURL('image/webp', 0.9);
  }
}
