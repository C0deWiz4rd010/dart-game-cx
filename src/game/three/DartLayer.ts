import * as THREE from 'three';
import type { DartConfig } from '../state/types';
import type { Vec3 } from '../throw/flightPath';
import type { DartModelCache, DartView } from './dartFactory';
import { DART_PENETRATION } from './dartShape';

/** Zeigt fliegende und steckende Darts. Kennt keine Regeln, nur Orte und Richtungen. */
export class DartLayer {
  private readonly flying = new Map<number, DartView>();
  private stuck: DartView[] = [];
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

  /** Der Dart bleibt stecken. Seine Achse geht weiter genau durch den Trefferpunkt. */
  stick(id: number): void {
    const view = this.flying.get(id);
    if (!view) return;
    this.flying.delete(id);
    view.root.translateZ(DART_PENETRATION);
    this.stuck.push(view);
  }

  removeFlight(id: number): void {
    this.flying.get(id)?.release();
    this.flying.delete(id);
  }

  clear(): void {
    this.flying.forEach((view) => view.release());
    this.flying.clear();
    this.stuck.forEach((view) => view.release());
    this.stuck = [];
  }
}
