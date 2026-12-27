import * as THREE from 'three';
import type { DressedSet } from '../rpg/gear';
import type { Vec3 } from '../throw/flightPath';
import type { BoardMarks } from './BoardMarks';
import { DartCharms } from './DartCharms';
import type { DartModelCache, DartView } from './dartFactory';
import { FLOOR_Y, NEIGHBOUR_M, PULL_GAP_MS, QUIVER_MS, fallStep, pulledTo, quiverAt, rollAt, shadowOf, wobbleAt, type Falling, type Feel, type ShadowSpot } from './dartMotion';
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

/** Länge der Luftspur gegen die Leuchtspur, von träge bis flott. */
const airLength = (speed: number): number => 0.25 + 0.9 * Math.min(Math.max((speed - 50) / 40, 0), 1);

/** Bis hierhin reicht ein Dart hinter seiner Spitze. */
const TAIL_M = 0.14;
/** So lange braucht ein Abpraller, bis er flach liegt. */
const LIE_MS = 120;

interface Flying {
  view: DartView;
  feel: Feel;
}

interface Stuck extends Flying {
  /** Haltung in Ruhe und die Achse, um die der Dart nachzittert. */
  rest: THREE.Quaternion;
  axis: THREE.Vector3;
  /** Zeit seit dem letzten Stoß, danach ruht er. */
  ms: number;
  strength: number;
}

interface Fallen {
  view: DartView;
  body: Falling;
  spin: number;
  lieMs: number;
}

/** Zeigt fliegende und steckende Darts. Kennt keine Regeln, nur Orte und Richtungen. */
export class DartLayer {
  /** Bei wenig Bewegung fliegt und steckt alles ruhig. */
  calm = false;
  private readonly flying = new Map<number, Flying>();
  private stuck: Stuck[] = [];
  private falling: Fallen[] = [];
  /** Gezogene Darts auf dem Weg in die Hand. Der nächste Wurf wartet nicht auf sie. */
  private pulled: { view: DartView; ms: number; from: THREE.Vector3; hole: boolean }[] = [];
  private readonly ahead = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly charms: DartCharms;
  private streak: THREE.Mesh | null = null;
  private air: THREE.MeshBasicMaterial | null = null;
  /** Darts dieses Matches, unsichtbar in der Szene. So sind Bilder und Shader schon da, wenn der erste fliegt. */
  private ready: DartView[] = [];

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly cache: DartModelCache,
    /** Schatten und Einstiche. In der Bar gibt es keine, dort steht man zu weit weg. */
    private readonly marks: BoardMarks | null = null
  ) {
    this.charms = new DartCharms(scene);
  }

  /** Wohin man greift, um sie zu ziehen. */
  get stuckAt(): THREE.Vector3 | null {
    return this.stuck[0]?.view.root.position ?? null;
  }

  get stuckCount(): number {
    return this.stuck.length;
  }

  /** Legt die Darts eines Matches bereit, ohne Angabe räumt es sie weg. */
  prepare(darts: readonly { set: DressedSet; own: boolean }[]): readonly DartView[] {
    const before = this.ready;
    this.ready = darts.flatMap(({ set, own }) => {
      const flying = this.cache.acquire(set);
      flying.root.add(this.trail(set));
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
    this.flying.set(id, { view, feel: set.stats });
    if (set.look?.engraved || !this.calm) view.root.add(this.trail(set));
    this.scene.add(view.root);
    return view.root;
  }

  /** Leuchtspur des Meisterschliffs, zwei gekreuzte Streifen hinter dem Flight. Alle anderen ziehen einen Hauch Luft nach, je schneller, desto länger. */
  private trail({ look, stats }: DressedSet): THREE.Mesh {
    this.streak ??= new THREE.Mesh(streakGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const trail = this.streak.clone();
    trail.name = TRAIL;
    if (look?.engraved) return trail;
    this.air ??= Object.assign((this.streak.material as THREE.MeshBasicMaterial).clone(), { color: new THREE.Color(0.14, 0.085, 0.075) });
    trail.material = this.air;
    trail.scale.set(0.7, 0.7, airLength(stats.speed));
    // Der Anfang bleibt gleich hinter dem Flight, egal wie lang die Spur ist.
    trail.position.z = TRAIL_START * (trail.scale.z - 1);
    return trail;
  }

  private dropTrail({ root }: DartView): void {
    root.getObjectByName(TRAIL)?.removeFromParent();
  }

  /** `share` 0..1 ist der geflogene Anteil. */
  updateFlight(id: number, position: Vec3, velocity: Vec3, share = 1): void {
    const flying = this.flying.get(id);
    if (!flying) return;
    const { root } = flying.view;
    root.position.set(position.x, position.y, position.z);
    root.lookAt(this.ahead.set(position.x + velocity.x, position.y + velocity.y, position.z + velocity.z));
    if (this.calm) return;
    const { x, y } = wobbleAt(share, id, flying.feel);
    root.rotateX(x);
    root.rotateY(y);
    root.rotateZ(rollAt(share, id));
  }

  setVisible(id: number, visible: boolean): void {
    const root = this.flying.get(id)?.view.root;
    if (root) root.visible = visible;
  }

  /** Der Dart bleibt stecken. Seine Achse geht weiter genau durch den Trefferpunkt. */
  stick(id: number): void {
    const flying = this.flying.get(id);
    if (!flying) return;
    this.flying.delete(id);
    this.dropTrail(flying.view);
    const { root } = flying.view;
    root.translateZ(DART_PENETRATION);
    for (const other of this.stuck) {
      const away = Math.hypot(other.view.root.position.x - root.position.x, other.view.root.position.y - root.position.y);
      if (away < NEIGHBOUR_M) Object.assign(other, { ms: 0, strength: 0.4 });
    }
    this.stuck.push({ ...flying, ...this.restOf(root, id), ms: 0, strength: 1 });
  }

  /** Mias Fäden zwischen den drei Darts einer Aufnahme. */
  tie(): void {
    if (this.stuck.length === 3) this.charms.tie(this.stuck.map(({ view }) => view.root), this.calm);
  }

  /** Ein goldener Glanz läuft über den zuletzt gesteckten Dart. */
  shine(): void {
    const last = this.stuck[this.stuck.length - 1];
    if (last && !this.calm) this.charms.shine(last.view.root);
  }

  /** Nachzittern quer zur Achse, meist auf und ab. */
  private restOf(root: THREE.Object3D, id: number): Pick<Stuck, 'rest' | 'axis'> {
    const lean = Math.sin(id * 7.1) * 0.7;
    return { rest: root.quaternion.clone(), axis: new THREE.Vector3(Math.cos(lean), Math.sin(lean), 0) };
  }

  /** Ein Dart, der schon steckt, etwa nach dem Vorspulen. */
  place(at: Vec3, set: DressedSet): void {
    const view = this.cache.acquire(set);
    view.root.position.set(at.x, at.y, at.z);
    view.root.lookAt(this.ahead.set(at.x, at.y - 0.12, at.z - 1));
    view.root.translateZ(DART_PENETRATION);
    this.scene.add(view.root);
    this.stuck.push({ view, feel: set.stats, ...this.restOf(view.root, this.stuck.length), ms: QUIVER_MS, strength: 0 });
  }

  /** Prallt ab und fällt zu Boden. Reine Optik, gewertet ist der Dart längst. */
  drop(id: number): void {
    const view = this.flying.get(id)?.view;
    if (!view) return;
    this.flying.delete(id);
    this.dropTrail(view);
    const sideways = Math.sin(id * 12.9) * 0.35;
    this.falling.push({ view, body: { y: view.root.position.y, velocity: { x: sideways, y: 0.35, z: 1.1 }, bounces: 0 }, spin: sideways > 0 ? 9 : -9, lieMs: 0 });
  }

  animate(dtMs: number): void {
    this.falling.forEach((fallen) => this.fall(fallen, dtMs));
    for (const dart of this.stuck) {
      if (dart.ms >= QUIVER_MS) continue;
      dart.ms = this.calm ? QUIVER_MS : dart.ms + dtMs;
      dart.view.root.quaternion.copy(dart.rest).multiply(this.turn.setFromAxisAngle(dart.axis, quiverAt(dart.ms, dart.feel, dart.strength)));
    }
    this.charms.animate(dtMs);
    this.pulled = this.pulled.filter((dart) => this.pullOn(dart, dtMs));
    this.marks?.shade(this.shadowSpots());
  }

  private fall(fallen: Fallen, dtMs: number): void {
    const { root } = fallen.view;
    if (fallen.lieMs >= LIE_MS) return;
    const dt = dtMs / 1000;
    fallen.body = fallStep(fallen.body, dt);
    const { y, velocity, bounces } = fallen.body;
    root.position.set(root.position.x + velocity.x * dt, y, root.position.z + velocity.z * dt);
    if (bounces < 2) return void root.rotateX((bounces === 0 ? fallen.spin : fallen.spin * 0.4) * dt);
    // Flach auf den Boden, die Spitze zeigt dorthin, wo sie zuletzt hinzeigte.
    fallen.lieMs += dtMs;
    const { x, z } = this.ahead.set(0, 0, 1).applyQuaternion(root.quaternion);
    const flat = new THREE.Object3D();
    flat.position.set(0, 0, 0);
    flat.lookAt(x || 0.01, -0.12 * Math.hypot(x, z), z);
    root.quaternion.slerp(flat.quaternion, Math.min(1, dtMs / Math.max(LIE_MS - fallen.lieMs + dtMs, 1)));
    root.position.y = FLOOR_Y;
  }

  private pullOn(dart: (typeof this.pulled)[number], dtMs: number): boolean {
    dart.ms += dtMs;
    if (dart.ms < 0) return true;
    const { root } = dart.view;
    if (dart.hole) {
      dart.hole = false;
      this.marks?.prick(dart.from.x, dart.from.y);
    }
    const way = pulledTo(dart.ms);
    if (!way) {
      dart.view.release();
      return false;
    }
    root.position.copy(dart.from);
    root.translateZ(-way.back);
    root.position.y -= way.down;
    return true;
  }

  private shadowSpots(): ShadowSpot[] {
    if (!this.marks) return [];
    const views = [...[...this.flying.values()].map(({ view }) => view), ...this.stuck.map(({ view }) => view), ...this.pulled.map(({ view }) => view)];
    return views.flatMap(({ root }) => {
      if (!root.visible) return [];
      const { x, y, z } = this.ahead.set(0, 0, -TAIL_M).applyQuaternion(root.quaternion).add(root.position);
      return shadowOf(root.position, { x, y, z }) ?? [];
    });
  }

  removeFlight(id: number): void {
    this.flying.get(id)?.view.release();
    this.flying.delete(id);
  }

  /** Zieht die steckenden Darts nacheinander heraus und meldet, wie viele es sind. Abpraller und Flüge verschwinden gleich. */
  pull(withHoles = true): number {
    const { stuck } = this;
    this.stuck = [];
    this.clear(false);
    this.pulled.push(...stuck.map(({ view, rest }, i) => {
      view.root.quaternion.copy(rest);
      return { view, ms: this.calm ? Infinity : -i * PULL_GAP_MS, from: view.root.position.clone(), hole: withHoles };
    }));
    // Auch ohne Bewegung bleiben die Einstiche.
    if (this.calm) this.animate(0);
    return stuck.length;
  }

  /** Räumt sofort alles ab. Einstiche bleiben. */
  clear(withPulled = true): void {
    this.charms.clear();
    const gone = [...this.flying.values(), ...this.falling, ...this.stuck, ...(withPulled ? this.pulled : [])];
    gone.forEach(({ view }) => view.release());
    this.flying.clear();
    this.falling = [];
    this.stuck = [];
    if (withPulled) this.pulled = [];
  }
}
