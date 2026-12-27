import { Vector3 } from 'three';
import type { EntranceId, SignId, WearKind } from '../rpg/road';
import { CharacterLibrary } from '../characters/CharacterLibrary';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import { ENTRANCE_CLIP } from '../characters/gestures';
import { signReach, wristReach } from '../characters/signs';
import { clipMs } from '../characters/timing';
import { ModelStage } from './ModelStage';

/** Ausschnitt: Höhe der Mitte und halbe Bildgröße in Metern. */
const VIEWS = {
  body: { y: 0.84, w: 0.5, h: 0.93 },
  party: { y: 0.93, w: 0.64, h: 1.04 },
  head: { y: 1.43, w: 0.34, h: 0.34 },
  hand: { y: 1.03, w: 0.44, h: 0.52 },
  chest: { y: 1.09, w: 0.42, h: 0.42 },
  pins: { y: 0.94, w: 0.4, h: 0.4 }
} as const;
/** Blick zum Betrachter, wie er am Anfang steht. */
const FRONT = new Vector3(0.9, 1.5, 2.6);
/** So lange zeigt die Figur Armband oder Handzeichen her. */
const SHOW_MS = 2600;
export type AvatarViewId = keyof typeof VIEWS;

/** Der eigene Avatar im Editor, drehbar mit Finger oder Maus. */
const keyOf = ({ id, hand }: FigureSpec): string => `${id}|${hand}`;

export class AvatarStage {
  private readonly stage: ModelStage;
  private readonly library = new CharacterLibrary();
  private view: CharacterView | null = null;
  private wanted = '';
  private closed = false;
  private presenting: ReturnType<typeof setTimeout> | undefined;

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
    const key = keyOf(spec);
    this.wanted = key;
    const { view } = this;
    if (view && keyOf(view.spec) === key) return view.dress(spec);
    const next = await this.library.create(spec);
    if (this.closed || this.wanted !== key) return next.dispose();
    this.view?.dispose();
    this.view = next;
    next.setExpression('smile');
    next.lookAt(FRONT);
    this.stage.show(next.root);
    void this.library.trim();
  }

  /** Führt vor, was gerade angelegt ist: das Band am Handgelenk, das Zeichen, den Auftritt. Danach steht die Figur wieder ruhig da. */
  present(kind: WearKind | 'pins' | 'title', id: string | null): void {
    clearTimeout(this.presenting);
    const { view } = this;
    if (!view) return;
    const { height } = view.spec;
    view.reach(kind === 'band' && id ? wristReach(height) : kind === 'sign' ? signReach(id as SignId | null, height) : null, this.calm);
    const clip = kind === 'entrance' ? (id ? ENTRANCE_CLIP[id as EntranceId] : 'good') : 'idle';
    if (!this.calm) view.play(clip);
    this.focus(kind === 'band' && id ? 'hand' : kind === 'pins' ? 'pins' : kind === 'glow' || kind === 'title' ? 'body' : 'party');
    this.presenting = setTimeout(() => {
      view.reach(null, this.calm);
      this.focus('body');
    }, kind === 'entrance' ? clipMs(clip) : SHOW_MS);
  }

  /** Kurze Geste, wenn etwas Neues angezogen ist. */
  play(clip: ClipId): void {
    if (!this.calm) this.view?.play(clip);
  }

  dispose(): void {
    this.closed = true;
    clearTimeout(this.presenting);
    this.view?.dispose();
    this.view = null;
    this.library.dispose();
    this.stage.dispose();
  }
}
