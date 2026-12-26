import { lookKey, type DressedSet } from '../rpg/gear';
import { DartModelCache, type DartView } from './dartFactory';
import { ModelStage } from './ModelStage';

const TURN_MS = 9000;

/** Der Dart der Werkstatt: liegt quer im Bild, rollt langsam um seine Achse und lässt sich mit Finger oder Maus drehen. */
export class DartStage {
  private readonly stage: ModelStage;
  private readonly cache = new DartModelCache();
  private view: DartView | null = null;
  private wanted = '';

  constructor(host: HTMLElement, calm: boolean) {
    this.stage = new ModelStage(host);
    this.stage.spin = 0;
    this.stage.fill(-1.15, 0.42);
    if (!calm) this.stage.onFrame = (dtMs) => this.view?.root.rotateZ((dtMs / TURN_MS) * Math.PI * 2);
  }

  /** Wechselt erst, wenn das neue Set fertig bemalt ist. Eine überholte Anfrage ändert nichts mehr. */
  async show(set: DressedSet): Promise<void> {
    const key = lookKey(set);
    this.wanted = key;
    const next = this.cache.acquire(set);
    await next.ready;
    if (this.wanted !== key) return next.release();
    const roll = this.view?.root.rotation.z ?? 0.3;
    this.view?.release();
    this.view = next;
    this.stage.show(next.root);
    next.root.rotation.z = roll;
  }

  dispose(): void {
    this.wanted = '';
    this.view?.release();
    this.view = null;
    this.cache.dispose();
    this.stage.dispose();
  }
}
