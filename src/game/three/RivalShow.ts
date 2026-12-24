import { dressed, type Guise } from '../characters/figures';
import { releaseMs } from '../characters/timing';
import type { GameClock } from '../flow/GameClock';
import { PACE, throwCue, turnStyle, type Mood, type StyleInput, type TurnStyle } from '../flow/turnShow';
import type { PointMm } from '../rules/board';
import type { DartSet } from '../darts/catalogue';
import type { Vec3 } from '../throw/flightPath';
import type { BoardScene } from './BoardScene';
import { boardToWorld } from './units';
import { Vector3 } from 'three';

const INTRO_MS = 2200;

/** Kennung aus `ai/roster.ts` oder eine umgefärbte Figur. */
export type Guest = string | Guise | null;

/**
 * Regie für den Zug des Gegners. Sie bekommt Anweisungen vom Ablauf und gibt nur zurück, wie lange die
 * Phase stehen soll. Ob eine Animation fehlt oder hängt, ist für das Match egal.
 */
export class RivalShow {
  private style: TurnStyle = 'compact';
  private cues: (() => void)[] = [];
  /** Schon gezeigte Reaktion dieser Aufnahme, damit Leg- und Matchende sie nicht neu starten. */
  private reacted = false;

  constructor(
    private readonly scene: BoardScene,
    private readonly clock: GameClock
  ) {}

  /** Der Zug läuft gerade mit Kameraschnitten. */
  get isFull(): boolean {
    return this.style === 'full';
  }

  /** Die Figur ist geladen und steht in der Kneipe. */
  get isThere(): boolean {
    return this.scene.rival.view !== null;
  }

  load(who: Guest): Promise<void> {
    return this.scene.rival.load(who === null ? null : dressed(typeof who === 'string' ? { baseId: who, palette: {} } : who));
  }

  /** Bild hinter den Menüs: der Gegner an der Linie oder ohne Gegner die Scheibe. */
  async present(who: Guest): Promise<void> {
    this.cancel();
    this.scene.rivalDart(null);
    this.scene.setShot({ kind: who ? 'lounge' : 'board' });
    const before = this.scene.rival.view;
    await this.load(who);
    const { view } = this.scene.rival;
    if (view && view !== before) {
      view.setExpression('smile');
      view.play('intro');
    }
  }

  /** Auftritt vor dem ersten Dart. Liefert, wie lange er dauert. */
  intro(calm: boolean): number {
    const { view } = this.scene.rival;
    if (!view || calm) return 0;
    this.scene.setShot({ kind: 'reaction', wide: true });
    view.setExpression('smile');
    view.play('intro');
    return INTRO_MS;
  }

  /** Der Gegner legt an. Liefert die Zeit bis zum Loslassen. */
  aim(dart: number, input: StyleInput, set: DartSet): number {
    this.cancel();
    const { view } = this.scene.rival;
    if (dart === 0) this.style = view ? turnStyle(input) : 'compact';
    const pace = dart === 0 ? PACE[this.style].firstMs : PACE[this.style].nextMs;
    this.scene.setShot(this.style === 'full' ? { kind: 'rival' } : null);
    this.scene.rivalDart(set);
    if (!view) return pace;
    const clip = view.spec.throwClip;
    const cue = throwCue(pace, releaseMs(clip));
    view.setExpression('focus');
    if (dart === 0) view.play(this.style === 'full' ? 'stance' : 'aim');
    if (dart === 0 && this.style === 'full') this.cue(cue.startMs * 0.35, () => view.play('aim', { fadeMs: 320 }));
    this.cue(cue.startMs, () => view.play(clip, { fadeMs: Math.min(120, cue.startMs + 60), timeScale: cue.timeScale }));
    return pace;
  }

  /** Der Dart verlässt die Hand, im selben Augenblick springt die Kamera zur Scheibe. */
  fly(aim: PointMm, hit: PointMm): Vec3 {
    const from = this.scene.rivalTip();
    this.scene.rivalDart(null);
    if (this.style === 'full') {
      this.scene.setShot({ kind: 'impact', from: boardToWorld(aim, new Vector3()), to: boardToWorld(hit, new Vector3()) });
    }
    return from;
  }

  landed(last: boolean): number {
    if (!last) this.scene.rival.view?.play('reload', { timeScale: 1.7 });
    return PACE[this.style].landedMs;
  }

  /** Große Momente bekommen auch in der kurzen Fassung ein Bild vom Gegner. */
  visitEnd(mood: Mood): number {
    const show = this.style === 'full' || mood.big;
    if (!this.reacted) this.react(mood);
    this.reacted = true;
    if (show && this.scene.rival.view) this.scene.setShot({ kind: 'reaction', wide: mood.big });
    return show ? PACE.full.visitEndMs : PACE.compact.visitEndMs;
  }

  react({ clip, expression }: Mood): void {
    const { view } = this.scene.rival;
    view?.setExpression(expression);
    if (clip) view?.play(clip);
  }

  /** Der Spieler ist dran, der Gegner schaut zu. */
  watch(): void {
    this.cancel();
    this.scene.setShot(null);
    this.scene.rivalDart(null);
    this.scene.rival.view?.play('watch', { fadeMs: 300 });
  }

  cancel(): void {
    this.reacted = false;
    this.cues.forEach((stop) => stop());
    this.cues = [];
  }

  private cue(ms: number, run: () => void): void {
    this.cues.push(this.clock.after(ms, run));
  }
}
