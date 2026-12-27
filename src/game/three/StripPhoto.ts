import * as THREE from 'three';
import { isStock, lookKey, type DressedSet } from '../rpg/gear';
import { assetUrl } from './assets';
import type { DartModelCache } from './dartFactory';

/** Maße und Haltung wie die in Blender gebackenen Bilder der Wurfleiste. */
const [WIDE, HIGH] = [224, 96];
const THICK = 1.75;
const TILT = (7 * Math.PI) / 180;
/** Etwas gerollt zeigt der Flight zwei Flügel statt einer Kante. */
const ROLL = 0.35;
/** Drehbilder für den Dart über dem Werfer. Vier gleiche Flügel, also schließt sich der Kreis nach einer Vierteldrehung. */
export const SPIN_FRAMES = 8;
const SPIN = { columns: 2, wide: 128, high: 56 };
/** So viele verschiedene Darts merkt es sich, mehr als an einer Scheibe stehen. */
const SPINS_KEPT = 5;

/** Umgebaute und selbst bedruckte Darts haben kein fertiges Bild. Dieses hier fotografiert sie einmal in einer Ecke der Leinwand. */
export class StripPhoto {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
  private readonly holder = new THREE.Group();
  private wanted = '';
  private photo: { key: string; url: string } | null = null;
  private readonly spins = new Map<string, string | null>();
  onReady: () => void = () => undefined;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly darts: DartModelCache) {
    // Dieselben Lampen wie beim eigenen Arm, sonst bräuchte es neue Shader.
    const key = new THREE.DirectionalLight('#fff4e0', 3.2);
    const rim = new THREE.DirectionalLight('#ffe2b8', 1.6);
    key.position.set(-0.4, 1, 0.9);
    rim.position.set(0.8, 0.3, 0.6);
    this.scene.add(key, rim, new THREE.HemisphereLight('#fff6e6', '#8a7258', 1.5), this.holder);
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

  /** Alle Drehbilder untereinander, `null` solange sie fehlen. */
  spinOf(set: DressedSet, environment: THREE.Texture | null): string | null {
    const key = lookKey(set);
    const known = this.spins.get(key);
    if (known !== undefined) return known;
    this.spins.set(key, null);
    if (this.spins.size > SPINS_KEPT) this.spins.delete(this.spins.keys().next().value as string);
    void this.film(set, key, environment);
    return null;
  }

  private async film(set: DressedSet, key: string, environment: THREE.Texture | null): Promise<void> {
    const view = this.darts.acquire(set, 'hand');
    await view.ready;
    const rolls = Array.from({ length: SPIN_FRAMES }, (_, i) => (i / SPIN_FRAMES) * (Math.PI / 2));
    const url = this.spins.has(key) ? this.shoot(view.root, environment, rolls, { ...SPIN, tilt: 0 }) : null;
    view.release();
    if (!url) return;
    this.spins.set(key, url);
    this.onReady();
  }

  private async take(set: DressedSet, key: string, environment: THREE.Texture | null): Promise<void> {
    const view = this.darts.acquire(set, 'hand');
    await view.ready;
    const url = this.wanted === key ? this.shoot(view.root, environment, [ROLL], { columns: 1, wide: WIDE, high: HIGH, tilt: TILT }) : null;
    view.release();
    if (!url) return;
    this.photo = { key, url };
    this.onReady();
  }

  /** Knipst den Dart je Rollwinkel einmal und legt die Bilder untereinander. */
  private shoot(dart: THREE.Group, environment: THREE.Texture | null, rolls: readonly number[], { columns, wide, high, tilt }: { columns: number; wide: number; high: number; tilt: number }): string | null {
    const pen = document.createElement('canvas').getContext('2d');
    const { renderer, camera, holder, scene } = this;
    const { domElement } = renderer;
    const rows = Math.ceil(rolls.length / columns);
    if (!pen || domElement.width < wide * columns || domElement.height < high * rows) return null;
    const box = new THREE.Box3().setFromObject(dart);
    const length = box.max.z - box.min.z;
    // Spitze nach links wie auf den gebackenen Bildern.
    dart.rotation.set(0, -Math.PI / 2, 0);
    dart.position.x = (box.max.z + box.min.z) / 2;
    const thick = new THREE.Group();
    thick.scale.set(1, THICK, THICK);
    const roll = new THREE.Group();
    roll.add(dart);
    thick.add(roll);
    holder.add(thick);
    holder.rotation.z = tilt;
    scene.environment = environment;
    scene.environmentIntensity = 0.8;
    const half = (length * 1.04) / 2;
    [camera.left, camera.right, camera.top, camera.bottom] = [-half, half, (half * high) / wide, (-half * high) / wide];
    camera.updateProjectionMatrix();

    const ratio = renderer.getPixelRatio();
    const size = renderer.getSize(new THREE.Vector2());
    renderer.setScissorTest(true);
    rolls.forEach((angle, i) => {
      const spot = [((i % columns) * wide) / ratio, (Math.floor(i / columns) * high) / ratio, wide / ratio, high / ratio] as const;
      renderer.setScissor(...spot);
      renderer.setViewport(...spot);
      roll.rotation.x = angle;
      renderer.render(scene, camera);
    });
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    [pen.canvas.width, pen.canvas.height] = [wide, high * rolls.length];
    rolls.forEach((_, i) => pen.drawImage(domElement, (i % columns) * wide, domElement.height - high * (Math.floor(i / columns) + 1), wide, high, 0, high * i, wide, high));
    holder.clear();
    return pen.canvas.toDataURL('image/webp', 0.9);
  }
}
