import * as THREE from 'three';
import type { Medal } from '../album/medals';
import { createMedal, type MedalModel } from './medalModel';
import { ModelStage } from './ModelStage';

const DROP_MS = 900;
/** Oben am Band aufgehängt. */
const HOOK_Y = 1.3;

/** Ein Orden an seinem Band: Er fällt ins Bild, dreht sich einmal und pendelt aus. */
export class MedalStage {
  private readonly stage: ModelStage;
  private readonly swing = new THREE.Group();
  private model: MedalModel | null = null;
  private call = 0;
  private shown = '';
  private ms = 0;

  constructor(host: HTMLElement, private readonly calm: boolean) {
    this.stage = new ModelStage(host);
    this.stage.spin = 0;
    this.stage.aim({ y: 0.36, w: 0.62, h: 0.98 }, true);
    this.stage.look(0, 0.06);
    this.swing.position.y = HOOK_Y;
    if (!calm) this.stage.onFrame = (dtMs) => this.move(dtMs);
  }

  /** `open` ist ein Orden, der noch fehlt: nur sein Umriss, ohne Auftritt. */
  async show(medal: Medal, open = false): Promise<void> {
    const key = `${medal.id}${open ? '?' : ''}`;
    if (key === this.shown) return;
    this.shown = key;
    const call = (this.call += 1);
    const model = await createMedal(medal);
    if (call !== this.call) return model.dispose();
    this.swing.clear();
    this.model?.dispose();
    this.model = model;
    model.root.position.y = -HOOK_Y;
    this.swing.add(model.root);
    this.ms = open ? DROP_MS * 4 : 0;
    this.stage.look(0, 0.06);
    this.move(0);
    this.stage.show(this.swing);
  }

  dispose(): void {
    this.call += 1;
    this.model?.dispose();
    this.model = null;
    this.stage.dispose();
  }

  private move(dtMs: number): void {
    if (this.calm) return;
    this.ms += dtMs;
    const t = Math.min(this.ms / DROP_MS, 1);
    const eased = 1 - (1 - t) ** 3;
    this.swing.position.y = HOOK_Y + (1 - eased) * 2.4;
    const s = this.ms / 1000;
    this.swing.rotation.y = (1 - eased) * Math.PI * 2 + 0.42 * Math.sin(s * 0.9);
    this.swing.rotation.z = 0.35 * Math.exp(-s * 0.9) * Math.cos(s * 4.2) * t;
  }
}
