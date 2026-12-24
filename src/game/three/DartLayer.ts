import * as THREE from 'three';
import type { DartConfig } from '../state/types';
import type { Vec3 } from '../throw/flightPath';
import type { DartModelCache, DartView } from './dartFactory';
import { DART_PENETRATION } from './dartShape';

/** Zeigt fliegende und steckende Darts. Kennt keine Regeln, nur Orte und Richtungen. */
export class DartLayer {
  private readonly flying = new Map<number, DartView>();
  private stuck: DartView[] = [];
  private falling: { view: DartView; velocity: THREE.Vector3; spin: number }[] = [];
  private readonly ahead = new THREE.Vector3();

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly cache: DartModelCache
  ) {}

  get stuckCount(): number {
    return this.stuck.length;
  }

  showFlight(id: number, config: DartConfig): THREE.Object3D {
    this.removeFlight(id);
    const view = this.cache.acquire(config);
    this.flying.set(id, view);
    this.scene.add(view.root);
    return view.root;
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
    view.root.translateZ(DART_PENETRATION);
    this.stuck.push(view);
  }

  /** Ein Dart, der schon steckt, etwa nach dem Vorspulen. */
  place(at: Vec3, config: DartConfig): void {
    const view = this.cache.acquire(config);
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
