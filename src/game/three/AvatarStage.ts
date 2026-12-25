import { Vector3 } from 'three';
import { CharacterLibrary } from '../characters/CharacterLibrary';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import { ModelStage } from './ModelStage';

/** Ausschnitt: Höhe der Mitte und halbe Bildgröße in Metern. */
const VIEWS = {
  body: { y: 0.87, w: 0.5, h: 0.96 },
  party: { y: 0.95, w: 0.62, h: 1.04 },
  head: { y: 1.55, w: 0.27, h: 0.27 },
  chest: { y: 1.22, w: 0.42, h: 0.42 }
} as const;
/** Blick zum Betrachter, wie er am Anfang steht. */
const FRONT = new Vector3(0.9, 1.65, 2.6);
export type AvatarViewId = keyof typeof VIEWS;

/** Der eigene Avatar im Editor, drehbar mit Finger oder Maus. */
export class AvatarStage {
  private readonly stage: ModelStage;
  private readonly library = new CharacterLibrary();
  private view: CharacterView | null = null;
  private wanted = '';
  private closed = false;

  constructor(host: HTMLElement, private readonly calm: boolean) {
    this.stage = new ModelStage(host);
    this.stage.spin = 0;
    this.stage.setLight('portrait');
    this.stage.look(0.35, 0.04);
    this.focus('body', true);
    this.stage.onFrame = (dtMs) => this.view?.update(dtMs);
  }

  focus(id: AvatarViewId, now = this.calm): void {
    this.stage.aim(VIEWS[id], now);
  }

  /** Farben gelten sofort. Andere Bausteine erscheinen, sobald sie geladen sind, bis dahin bleibt der alte Stand stehen. */
  async show(spec: FigureSpec): Promise<void> {
    const key = `${spec.id}|${spec.hand}`;
    this.wanted = key;
    const { view } = this;
    if (view && `${view.spec.id}|${view.spec.hand}` === key) return view.setColours(spec.palette);
    const next = await this.library.create(spec);
    if (this.closed || this.wanted !== key) return next.dispose();
    this.view?.dispose();
    this.view = next;
    next.setExpression('smile');
    next.lookAt(FRONT);
    this.stage.show(next.root);
    void this.library.trim();
  }

  /** Kurze Geste, wenn etwas Neues angezogen ist. */
  play(clip: ClipId): void {
    if (!this.calm) this.view?.play(clip);
  }

  dispose(): void {
    this.closed = true;
    this.view?.dispose();
    this.view = null;
    this.library.dispose();
    this.stage.dispose();
  }
}
