import * as THREE from 'three';

// Kleine stille Überraschungen an den steckenden Darts: Mias Fäden und der Glanz auf einer Gravur.

/** Drei Farben wie im geknüpften Band. */
const YARN = ['#ff5fa2', '#35d0c0', '#ffcf4a'] as const;
const PIECES = 24;
const HALF_M = 0.0019;
/** Ein Faden wächst von Flight zu Flight, danach schwingt er aus. */
const GROW_MS = 260;
const SWING_MS = 1400;
/** Am Ende des Flights ist er angeknotet. */
const KNOT = new THREE.Vector3(0, 0, -0.125);

const GLEAM_MS = 620;
const GLEAM_FROM = 0;
const GLEAM_TO = -0.14;

/** So weit hängt der Faden an der Stelle `t` (0..1) durch, `ms` nach dem Knoten. */
export const sagAt = (t: number, ms: number, length: number): number => {
  const swing = ms < SWING_MS ? Math.sin(ms / 62) * Math.exp(-ms / 330) * 0.6 : 0;
  return 4 * t * (1 - t) * length * (0.13 + swing * 0.16);
};

/** Mias Fäden: Stecken alle drei Darts einer Aufnahme, verbindet sie ein buntes Dreieck. */
class Yarn {
  readonly root = new THREE.Group();
  private readonly threads: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  private ends: THREE.Vector3[] = [];
  private ms = 0;

  constructor() {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.threads = YARN.map((_, i) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((PIECES + 1) * 6), 3));
      // Abwechselnd geknotet, sonst sähe er aus wie ein Laserstrahl.
      const colours = Array.from({ length: PIECES + 1 }, (_, k) => new THREE.Color(YARN[(i + Math.floor(k / 3)) % 3])).flatMap(({ r, g, b }) => [r, g, b, r * 0.72, g * 0.72, b * 0.72]);
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
      geometry.setIndex(Array.from({ length: PIECES }, (_, k) => [2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2]).flat());
      const thread = new THREE.Mesh(geometry, material);
      thread.frustumCulled = false;
      this.root.add(thread);
      return thread;
    });
    this.root.visible = false;
  }

  tie(darts: readonly THREE.Object3D[], calm: boolean): void {
    this.ends = darts.map((dart) => KNOT.clone().applyQuaternion(dart.quaternion).add(dart.position));
    this.ms = calm ? SWING_MS + 2 * GROW_MS : 0;
    this.root.visible = true;
    this.draw();
  }

  untie(): void {
    this.root.visible = false;
  }

  animate(dtMs: number): void {
    if (!this.root.visible || this.ms > SWING_MS + 2 * GROW_MS) return;
    this.ms += dtMs;
    this.draw();
  }

  private draw(): void {
    this.threads.forEach(({ geometry }, i) => {
      const [from, to] = [this.ends[i], this.ends[(i + 1) % this.ends.length]];
      const ms = this.ms - i * GROW_MS * 0.5;
      const length = from.distanceTo(to);
      geometry.setDrawRange(0, 6 * Math.round(PIECES * Math.min(Math.max(ms / GROW_MS, 0), 1)));
      const at = geometry.getAttribute('position') as THREE.BufferAttribute;
      // Quer zum Faden in der Bildebene, damit er von vorn überall gleich dick ist.
      const [nx, ny] = [(-(to.y - from.y) / (length || 1)) * HALF_M, ((to.x - from.x) / (length || 1)) * HALF_M];
      for (let k = 0; k <= PIECES; k += 1) {
        const t = k / PIECES;
        const [x, y, z] = [from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - sagAt(t, Math.max(ms, 0), length), from.z + (to.z - from.z) * t];
        at.setXYZ(2 * k, x + nx, y + ny, z);
        at.setXYZ(2 * k + 1, x - nx, y - ny, z);
      }
      at.needsUpdate = true;
    });
  }

  dispose(): void {
    this.threads.forEach(({ geometry }) => geometry.dispose());
    this.threads[0].material.dispose();
  }
}

/** Stern mit vier Zacken, außen schwarz. Schwarz leuchtet bei additiver Mischung nicht. */
const starGeometry = (): THREE.BufferGeometry => {
  const corners = Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 === 0 ? 0.034 : 0.0055;
    return [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r, 0];
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, ...corners.flat()], 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.86, 0.5, ...corners.flatMap((_, i) => (i % 2 === 0 ? [0, 0, 0] : [0.5, 0.34, 0.1]))], 3));
  geometry.setIndex(Array.from({ length: 8 }, (_, i) => [0, i + 1, ((i + 1) % 8) + 1]).flat());
  return geometry;
};

/** Goldener Glanz, der einmal über einen gravierten Dart läuft. */
class Gleam {
  readonly root = new THREE.Mesh(starGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
  private dart: THREE.Object3D | null = null;
  private ms = 0;

  constructor() {
    this.root.visible = false;
    this.root.renderOrder = 5;
  }

  start(dart: THREE.Object3D): void {
    this.dart = dart;
    this.ms = 0;
  }

  stop(): void {
    this.dart = null;
    this.root.visible = false;
  }

  animate(dtMs: number): void {
    if (!this.dart) return;
    this.ms += dtMs;
    const t = this.ms / GLEAM_MS;
    if (t >= 1) return this.stop();
    this.root.visible = true;
    this.root.position.set(0, 0, GLEAM_FROM + (GLEAM_TO - GLEAM_FROM) * t).applyQuaternion(this.dart.quaternion).add(this.dart.position);
    this.root.rotation.z = t * 1.4;
    this.root.scale.setScalar(Math.max(Math.sin(t * Math.PI), 0.01));
  }

  dispose(): void {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

/** Entsteht erst, wenn jemand Band oder Gravur trägt. */
export class DartCharms {
  private yarn: Yarn | null = null;
  private gleam: Gleam | null = null;

  constructor(private readonly scene: THREE.Object3D) {}

  tie(darts: readonly THREE.Object3D[], calm: boolean): void {
    if (!this.yarn) this.scene.add((this.yarn = new Yarn()).root);
    this.yarn.tie(darts, calm);
  }

  shine(dart: THREE.Object3D): void {
    if (!this.gleam) this.scene.add((this.gleam = new Gleam()).root);
    this.gleam.start(dart);
  }

  clear(): void {
    this.yarn?.untie();
    this.gleam?.stop();
  }

  animate(dtMs: number): void {
    this.yarn?.animate(dtMs);
    this.gleam?.animate(dtMs);
  }

  dispose(): void {
    [this.yarn, this.gleam].forEach((part) => {
      part?.root.removeFromParent();
      part?.dispose();
    });
    this.yarn = this.gleam = null;
  }
}
