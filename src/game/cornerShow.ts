import type { Hud } from '../ui/hud/Hud';
import type { Expression } from './characters/types';
import { clipMs } from './characters/timing';
import type { GameClock } from './flow/GameClock';
import type { Mood } from './flow/turnShow';
import type { BoardScene } from './three/BoardScene';
import type { Who } from './three/shots';

export interface CornerPort {
  hud: Pick<Hud, 'photo'>;
  scene: Pick<BoardScene, 'self' | 'liveIn' | 'photograph' | 'restSelf'>;
  clock: GameClock;
  calm(): boolean;
}

/** So lange lebt das kleine Bild nach einer gewöhnlichen Aufnahme. */
const SMALL_MS = 1100;
/** So lange steht das Foto. */
export const PHOTO_MS = 1900;
/** So lange wartet das Spiel darauf, bevor der Nächste anlegt. */
export const PHOTO_WAIT_MS = 1400;

/** Regie für die beiden Bilder in den Ecken: Wer reagiert, wird lebendig, bei großen Momenten springt sein Foto heraus. */
export class CornerShow {
  private stops: Partial<Record<Who | 'photo', () => void>> = {};
  private shown: Who | null = null;
  private rest: Expression = 'smile';

  constructor(private readonly port: CornerPort) {}

  /** Die eigene Figur bekommt hier auch ihr Gesicht. Beim Gegner führt `RivalShow` Regie. `name` macht aus dem Bild ein Foto. */
  react(who: Who, { clip, expression }: Pick<Mood, 'clip' | 'expression'>, name: string | null = null): void {
    const { scene, clock, calm } = this.port;
    const moves = clip !== null && !calm();
    const ms = Math.max(name === null ? SMALL_MS : PHOTO_MS, moves ? clipMs(clip) : 0);
    if (who === 'self') {
      const { view } = scene.self;
      view?.setExpression(expression);
      if (moves) view?.play(clip);
      this.stops.self?.();
      this.stops.self = clock.after(ms, () => this.settle());
    }
    scene.liveIn(who, ms);
    if (name !== null) this.pop(who, name);
  }

  private pop(who: Who, name: string): void {
    const { hud, scene, clock } = this.port;
    this.shown = who;
    scene.photograph(who);
    hud.photo.show(name, who === 'self');
    this.stops.photo?.();
    this.stops.photo = clock.after(PHOTO_MS, () => this.hide());
  }

  /** Ist jemand gleich groß im Bild, braucht er kein Foto mehr. */
  hide(who: Who | null = this.shown): void {
    if (who === null || who !== this.shown) return;
    this.stops.photo?.();
    this.shown = null;
    this.port.scene.photograph(null);
    this.port.hud.photo.hide();
  }

  /** Was die eigene Figur in Ruhe zeigt. Unter Druck steht ihr der Schweiß auf der Stirn. */
  feel(felt: number | null): void {
    const rest: Expression = (felt ?? 0) >= 0.5 ? 'nervous' : (felt ?? 0) >= 0.2 ? 'focus' : 'smile';
    if (rest === this.rest) return;
    this.rest = rest;
    if (!this.stops.self) this.settle();
  }

  private settle(): void {
    this.stops.self = undefined;
    this.port.scene.restSelf(this.rest);
  }

  reset(): void {
    this.hide();
    this.stops.self?.();
    this.stops = {};
    this.rest = 'smile';
    this.port.scene.restSelf(this.rest);
  }
}
