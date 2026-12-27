import * as THREE from 'three';
import type { DressedSet } from '../rpg/gear';
import type { Vec3 } from '../throw/flightPath';
import type { DartModelCache, DartView } from './dartFactory';
import { DART_PENETRATION } from './dartShape';

const TRAIL = 'leuchtspur';
const TRAIL_START = 0.13;
const TRAIL_LENGTH = 0.75;

/** Vorn hell und breit, hinten schwarz. Schwarz leuchtet bei additiver Mischung nicht. */
const streakGeometry = (): THREE.BufferGeometry => {
  const half = 0.012;
  const position: number[] = [];
  const colour: number[] = [];
  for (const [x, y] of [[1, 0], [0, 1]]) {
    const near = [-1, 1].map((side) => [side * half * x, side * half * y, -TRAIL_START]);
    const far = [0, 0, -TRAIL_START - TRAIL_LENGTH];
    position.push(...near[0], ...near[1], ...far);
    colour.push(0.5, 0.95, 1, 0.5, 0.95, 1, 0, 0, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  return geometry;
};

/** Zeigt fliegende und steckende Darts. Kennt keine Regeln, nur Orte und Richtungen. */
export class DartLayer {
  private readonly flying = new Map<number, DartView>();
  private stuck: DartView[] = [];
  private falling: { view: DartView; velocity: THREE.Vector3; spin: number }[] = [];
  private readonly ahead = new THREE.Vector3();
  private streak: THREE.Mesh | null = null;
  /** Darts dieses Matches, unsichtbar in der Szene. So sind Bilder und Shader schon da, wenn der erste fliegt. */
  private ready: DartView[] = [];

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly cache: DartModelCache
  ) {}

  get stuckCount(): number {
    return this.stuck.length;
  }

  /** Legt die Darts eines Matches bereit, ohne Angabe räumt es sie weg. */
  prepare(darts: readonly { set: DressedSet; own: boolean }[]): readonly DartView[] {
    const before = this.ready;
    this.ready = darts.flatMap(({ set, own }) => {
      const flying = this.cache.acquire(set);
      if (set.look?.engraved) flying.root.add(this.trail());
      return own ? [this.cache.acquire(set, 'hand'), flying] : [flying];
    });
    for (const { root } of this.ready) {
      root.visible = false;
      this.scene.add(root);
    }
    before.forEach((view) => view.release());
    return this.ready;
  }

  showFlight(id: number, set: DressedSet): THREE.Object3D {
    this.removeFlight(id);
    const view = this.cache.acquire(set);
    this.flying.set(id, view);
    if (set.look?.engraved) view.root.add(this.trail());
    this.scene.add(view.root);
    return view.root;
  }

  /** Leuchtspur des Meisterschliffs, zwei gekreuzte Streifen hinter dem Flight. */
  private trail(): THREE.Mesh {
    this.streak ??= new THREE.Mesh(streakGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const trail = this.streak.clone();
    trail.name = TRAIL;
    return trail;
  }

  private dropTrail({ root }: DartView): void {
    root.getObjectByName(TRAIL)?.removeFromParent();
  }

  updateFlight(id: number, position: Vec3, velocity: Vec3): void {
    const root = this.flying.get(id)?.root;
    if (!root) return;
    root.position.set(position.x, position.y, position.z);
    root.lookAt(this.ahead.set(position.x + velocity.x, position.y + velocity.y, position.z + velocity.z));
  }

  setVisible(id: number, visible: boolean): void {
    const root = this.flying.get(id)?.root;
    if (root) root.visible = visible;
  }

  /** Der Dart bleibt stecken. Seine Achse geht weiter genau durch den Trefferpunkt. */
  stick(id: number): void {
    const view = this.flying.get(id);
    if (!view) return;
    this.flying.delete(id);
    this.dropTrail(view);
    view.root.translateZ(DART_PENETRATION);
    this.stuck.push(view);
  }

  /** Ein Dart, der schon steckt, etwa nach dem Vorspulen. */
  place(at: Vec3, set: DressedSet): void {
    const view = this.cache.acquire(set);
    view.root.position.set(at.x, at.y, at.z);
    view.root.lookAt(this.ahead.set(at.x, at.y - 0.12, at.z - 1));
    view.root.translateZ(DART_PENETRATION);
    this.scene.add(view.root);
    this.stuck.push(view);
  }

  /** Prallt ab und fällt zu Boden. Reine Optik, gewertet ist der Dart längst. */
  drop(id: number): void {
    const view = this.flying.get(id);
    if (!view) return;
    this.flying.delete(id);
    this.dropTrail(view);
    const sideways = Math.sin(id * 12.9) * 0.35;
    this.falling.push({ view, velocity: new THREE.Vector3(sideways, 0.35, 1.1), spin: sideways > 0 ? 9 : -9 });
  }

  animate(dtMs: number): void {
    const dt = dtMs / 1000;
    this.falling = this.falling.filter(({ view, velocity, spin }) => {
      velocity.y -= 9.81 * dt;
      view.root.position.addScaledVector(velocity, dt);
      view.root.rotateX(spin * dt);
      if (view.root.position.y > 0) return true;
      view.release();
      return false;
    });
  }

  removeFlight(id: number): void {
    this.flying.get(id)?.release();
    this.flying.delete(id);
  }

  /** Räumt alles ab und meldet, wie viele Darts gesteckt haben. */
  clear(): number {
    const count = this.stuck.length;
    this.flying.forEach((view) => view.release());
    this.flying.clear();
    this.falling.forEach(({ view }) => view.release());
    this.falling = [];
    this.stuck.forEach((view) => view.release());
    this.stuck = [];
    return count;
  }
}
