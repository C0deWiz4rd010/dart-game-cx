import { dressed, type Guise } from '../characters/figures';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import { clipMs, releaseMs, walkPace } from '../characters/timing';
import { ENTRANCE_CLIP } from '../characters/gestures';
import type { EntranceId } from '../rpg/road';
import type { GameClock } from '../flow/GameClock';
import { FACES, MOMENT_MS, PACE, WINNER_HOLD_MS, aimMs, throwCue, turnStyle, type Mood, type StyleInput, type TurnStyle } from '../flow/turnShow';
import type { PointMm } from '../rules/board';
import type { DartSet } from '../darts/catalogue';
import type { Vec3 } from '../throw/flightPath';
import type { BoardScene } from './BoardScene';
import { marchSpeed, viewOf, type Who } from './shots';
import { CrownLift, loadCrownCup } from './CrownLift';
import { loadCityCup } from './pressKit';
import { MEET_MS, WIPE_MS, bumpFists, wipeBrow } from './meeting';
import { boardToWorld } from './units';
import { Vector3 } from 'three';

const INTRO_MS = 2200;
/** So lange läuft jeder über den Laufsteg. */
const MARCH_MS = 3900;
/** So lange zögert, wem der Druck zusetzt, vor jedem Dart. */
const HESITATE_MS = 180;
const GLANCE_MS = 420;

/** Kennung aus `ai/roster.ts` oder eine umgefärbte Figur. */
export type Guest = string | Guise | null;

export const guestSpec = (who: Guest): FigureSpec | null => (who === null ? null : dressed(typeof who === 'string' ? { baseId: who, palette: {} } : who));

/**
 * Regie für alle Figuren: den Zug des Gegners und die Auftritte des eigenen Avatars. Sie bekommt Anweisungen vom Ablauf und gibt nur zurück, wie lange die
 * Phase stehen soll. Ob eine Animation fehlt oder hängt, ist für das Match egal.
 */

/** So lange dauert die Siegerehrung, und dann geht der Pokal hoch. */
const CROWN_MS = 5200;
const LIFT_MS = 900;

export class RivalShow {
  private readonly crown = new CrownLift();
  private style: TurnStyle = 'compact';
  private cues: (() => void)[] = [];
  /** Zählt, wer an der Linie stehen soll. Wer zu spät geladen ist, tritt nicht mehr auf. */
  private guest = 0;
  /** Schon gezeigte Reaktion dieser Aufnahme, damit Leg- und Matchende sie nicht neu starten. */
  private reacted = false;
  private kept: (() => void)[] = [];
  /** Die Fäuste treffen sich. */
  onTouch: () => void = () => undefined;
  private isMeeting = false;

  constructor(
    private readonly scene: BoardScene,
    private readonly clock: GameClock
  ) {}

  /** Der Zug läuft gerade mit Kameraschnitten. */
  get isFull(): boolean {
    return this.style === 'full';
  }

  /** Beide Figuren sind geladen und stehen in der Kneipe. */
  get isThere(): boolean {
    return this.view('rival') !== null && this.view('self') !== null;
  }

  async load(rival: FigureSpec | null, self: FigureSpec): Promise<void> {
    this.guest += 1;
    await Promise.all([this.scene.rival.load(rival), this.loadSelf(self)]);
    this.scene.rival.watch(null);
  }

  /** Wer gleich an die Linie tritt, soll nicht erst laden müssen. Ersetzt den bisherigen Vorrat. */
  keep(specs: readonly FigureSpec[]): void {
    this.kept.forEach((release) => release());
    this.kept = specs.map((spec) => this.scene.holdFigure(spec));
  }

  /** Der Nächste tritt an die Linie. */
  async swap(rival: FigureSpec): Promise<void> {
    this.guest += 1;
    this.cancel();
    this.scene.rivalDart(null);
    await this.scene.rival.load(rival);
  }

  loadSelf(spec: FigureSpec): Promise<void> {
    return this.scene.self.load(spec);
  }

  private view(who: Who): CharacterView | null {
    return this.scene[who].view;
  }

  /** Bild hinter den Menüs: der Gegner an der Linie oder ohne Gegner die Scheibe. */
  async present(who: Guest): Promise<void> {
    this.cancel();
    const guest = (this.guest += 1);
    this.scene.rivalDart(null);
    const spec = guestSpec(who);
    this.scene.setShot({ kind: spec ? 'lounge' : 'board' });
    const before = this.scene.rival.view;
    await this.scene.rival.load(spec);
    // Inzwischen hat ein Match begonnen oder ein anderer ist dran.
    if (guest !== this.guest) return;
    const { view, subject } = this.scene.rival;
    // Im Menü gilt der Blick dir, nicht der Scheibe.
    this.scene.rival.watch(viewOf({ kind: 'lounge' }, subject).eye);
    if (view && view !== before) {
      view.setExpression('smile');
      view.play('intro');
    }
  }

  /** Einmarsch im Palast: erst der Gegner, dann man selbst. `onStep` meldet, wer gerade kommt. Liefert die Dauer, 0 ohne Figuren. */
  march(names: Record<Who, string>, onStep: (who: Who) => void): number {
    if (!this.isThere) return 0;
    this.cancel();
    (['rival', 'self'] as const).forEach((who, i) => {
      const run = (): void => {
        this.scene.setShot({ kind: 'march', who, ms: MARCH_MS });
        this.scene.announce(names[who]);
        const view = this.view(who);
        view?.setExpression('smile');
        view?.play('march');
        view?.pace(walkPace(marchSpeed(MARCH_MS), view.spec.legScale));
        onStep(who);
      };
      if (i === 0) run();
      else this.cue(i * MARCH_MS, run);
    });
    return 2 * MARCH_MS;
  }

  /** Auftritt vor dem ersten Dart. Liefert, wie lange er dauert. */
  intro(calm: boolean, entrance?: EntranceId): number {
    if (!this.view('rival') || calm) return 0;
    this.scene.setShot(this.isThere ? { kind: 'duel' } : { kind: 'reaction', wide: true });
    this.act('rival', { clip: 'intro', expression: 'smile' });
    // Nicht dieselbe Bewegung im Gleichschritt
    const clip = entrance ? ENTRANCE_CLIP[entrance] : 'good';
    this.act('self', { clip, expression: 'smile' }, Math.max(1, clipMs(clip) / INTRO_MS));
    return INTRO_MS;
  }

  /** Auftritt eines Gegners ohne Figur: ein Blick auf den Automaten. */
  introMachine(): number {
    this.scene.setShot({ kind: 'board' });
    return INTRO_MS;
  }

  /** Der Gegner legt an. Liefert die Zeit bis zum Loslassen. */
  aim(dart: number, input: StyleInput, set: DartSet): number {
    this.cancel();
    const shaky = input.mood === 'tense' || input.mood === 'cracked';
    const wipes = dart === 0 && (input.nervous || shaky) && !input.calm && this.scene.rival.view !== null;
    // Zögern sieht man auch ohne Wischen, dann aber nur kurz.
    const waitMs = wipes ? WIPE_MS : shaky ? HESITATE_MS : 0;
    const { view } = this.scene.rival;
    if (dart === 0) this.style = view ? turnStyle(input) : 'compact';
    const pace = aimMs(this.style, dart, input.tempo);
    this.scene.setShot(this.style === 'full' ? { kind: 'rival' } : null);
    this.scene.rivalDart(set);
    if (!view) return pace;
    if (wipes) wipeBrow(view, (ms, run) => this.cue(ms, run));
    if (shaky && dart > 0 && this.style === 'full') this.glance();
    const clip = view.spec.throwClip;
    const cue = throwCue(pace, releaseMs(clip));
    view.setExpression((input.mood && FACES[input.mood]) ?? 'focus');
    if (dart === 0) view.play(this.style === 'full' ? 'stance' : 'aim');
    if (dart === 0 && this.style === 'full') this.cue(waitMs + cue.startMs * 0.35, () => view.play('aim', { fadeMs: 320 }));
    this.cue(waitMs + cue.startMs, () => view.play(clip, { fadeMs: Math.min(120, cue.startMs + 60), timeScale: cue.timeScale }));
    return waitMs + pace;
  }

  /** Ein kurzer Blick zur Seite, ob du noch zuschaust. */
  private glance(): void {
    const { rival } = this.scene;
    rival.watch(viewOf({ kind: 'lounge' }, rival.subject).eye);
    this.cue(GLANCE_MS, () => rival.watch(null));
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

  /** Der Mund geht mit, solange die Sprechblase steht. */
  talk(ms: number): void {
    this.view('rival')?.talk(ms);
  }

  react(mood: Mood): void {
    this.act('rival', mood);
  }

  /** Bild von einem großen Moment eines Spielers. Liefert, wie lange es steht. */
  moment(who: Who, mood: Mood): number {
    this.act(who, mood);
    this.scene.setShot({ kind: 'reaction', wide: true, who });
    return MOMENT_MS;
  }

  /** Wer als Nächstes wirft, solange das Gerät weitergegeben wird. */
  next(who: Who): void {
    this.act(who, { clip: 'idle', expression: 'smile' });
    this.scene.setShot({ kind: 'reaction', wide: false, who });
  }

  /**
   * Schlussbild: Zu zweit gibt es erst die Faust, dann feiert der Sieger allein, danach stehen beide nebeneinander.
   * Liefert die Dauer der ersten beiden Teile, 0 ohne sie. Die Geste läuft immer ganz durch, auch nach einer Wiederholung.
   */
  finale(winner: Who, clip: ClipId, calm: boolean, meets = false): number {
    const ms = clipMs(clip) + WINNER_HOLD_MS;
    const loser: Who = winner === 'self' ? 'rival' : 'self';
    this.cancel();
    this.scene.rivalDart(null);
    const feel = (): void => {
      this.act(winner, { clip, expression: 'cheer' });
      this.act(loser, { clip: 'lose', expression: 'sad' });
    };
    if (meets && !calm && this.isThere) {
      this.meet(winner, loser);
      this.cue(MEET_MS, () => {
        this.part();
        feel();
        this.scene.setShot({ kind: 'winner', who: winner, ms });
      });
      return MEET_MS + ms;
    }
    feel();
    if (calm || !this.view(winner)) {
      this.together(winner);
      return 0;
    }
    this.scene.setShot({ kind: 'winner', who: winner, ms });
    return ms;
  }

  /** Vor dem Finale, damit der Pokal bei der Siegerehrung schon da ist. */
  prepareCrown(cup: 'krone' | 'stadt'): void {
    void (cup === 'krone' ? loadCrownCup() : loadCityCup());
  }

  /** Siegerehrung: Im Palast steht der Name auf der Leinwand, der Pokal geht in die Höhe. Liefert die Dauer. */
  crowned(name: string, cup: 'krone' | 'stadt', onLift: () => void): number {
    const { view } = this.scene.self;
    if (!view) return 0;
    this.cancel();
    this.scene.setShot({ kind: 'crown', who: 'self', ms: CROWN_MS });
    if (cup === 'krone') this.scene.announce(name);
    this.act('self', { clip: 'idle', expression: 'smile' });
    void this.crown.take(view, cup);
    this.cue(LIFT_MS, () => {
      this.crown.lift();
      view.setExpression('cheer');
      onLift();
    });
    return CROWN_MS;
  }

  /** Sieger und Verlierer nebeneinander, hinter der Ergebniskarte. */
  together(winner: Who): void {
    this.part();
    // Der Automat hat keine Figur, sein Gesicht ist die Scheibe.
    this.scene.setShot(this.isThere ? { kind: 'duel' } : this.view(winner) ? { kind: 'reaction', wide: true, who: winner } : { kind: 'board' });
  }

  private meet(winner: Who, loser: Who): void {
    this.isMeeting = true;
    this.act(winner, { clip: 'idle', expression: 'smile' });
    this.act(loser, { clip: 'idle', expression: 'neutral' });
    this.scene.setShot({ kind: 'meet' });
    bumpFists(this.scene.self, this.scene.rival, (ms, run) => this.cue(ms, run), () => this.onTouch());
  }

  /** Beide lassen voneinander ab. */
  private part(): void {
    if (!this.isMeeting) return;
    this.isMeeting = false;
    for (const who of [this.scene.self, this.scene.rival]) {
      who.view?.reach(null);
      who.watch(null);
      who.turnTo(0);
    }
  }

  /** Der Fauststoß läuft noch, der Sieger hat also noch nicht gejubelt. */
  get isGreeting(): boolean {
    return this.isMeeting;
  }

  private act(who: Who, { clip, expression }: Pick<Mood, 'clip' | 'expression'>, timeScale = 1): void {
    const view = this.view(who);
    view?.setExpression(expression);
    if (clip) view?.play(clip, { timeScale });
  }

  /** Der Spieler ist dran, der Gegner schaut zu. */
  watch(): void {
    this.cancel();
    this.scene.setShot(null);
    this.scene.rivalDart(null);
    this.scene.rival.view?.play('watch', { fadeMs: 300 });
  }

  cancel(): void {
    this.crown.drop();
    this.reacted = false;
    this.part();
    this.scene.rival.view?.reach(null);
    this.scene.rival.watch(null);
    this.cues.forEach((stop) => stop());
    this.cues = [];
  }

  private cue(ms: number, run: () => void): void {
    this.cues.push(this.clock.after(ms, run));
  }
}
