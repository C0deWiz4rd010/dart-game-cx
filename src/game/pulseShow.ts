import type { Hud } from '../ui/hud/Hud';
import { bpmOf } from '../ui/hud/pulseRing';
import { pressureText } from '../ui/texts/pressure';
import type { AudioBus } from './audio/AudioBus';
import type { MatchState, Seat } from './flow/matchFlow';
import { loadOf, type Why } from './flow/pressure';
import type { BoardScene } from './three/BoardScene';
import { vibrate } from './systems/haptics';

export interface PulsePort {
  hud: Hud;
  audio: AudioBus;
  scene: BoardScene;
  /** Gefühlter Druck eines Platzes, `null` wenn dort keiner gezeigt wird. */
  felt(match: MatchState, seat: Seat): number | null;
  calm(): boolean;
  vibration(): boolean;
  /** Die kurze Erklärung wurde schon gezeigt. */
  knows(): boolean;
}

/** So lange braucht die Anzeige für den ganzen Weg. */
const RISE_MS = 1600;
/** Ab hier hört und spürt man das Herz. */
const HEAR_FROM = 0.2;
const FEEL_FROM = 0.45;
/** Unter diesem Wert bleibt der Ring in einer Kneipe ohne Druck weg. */
const SHOW_FROM = 0.05;
const KICK = [9, 90, 13];

/** Zeigt den Druck: Ring, Herzschlag, zitternde Hand, dunkler Rand. Gerechnet wird in `flow/pressure.ts`. */
export class PulseShow {
  private shown: (number | null)[] = [];
  private phase = 0;
  private told = '';
  private match = '';

  constructor(private readonly port: PulsePort) {}

  reset(): void {
    this.shown = [];
    this.phase = 0;
    this.told = '';
    this.apply(0);
    this.port.hud.setPulses([]);
  }

  step(dtMs: number, match: MatchState | null): void {
    const { port } = this;
    if (!match?.pulse) {
      if (this.shown.length > 0) this.reset();
      return;
    }
    const id = `${match.matchId}|${match.seed}`;
    if (id !== this.match) {
      this.reset();
      this.match = id;
    }
    const heavy = (match.format.pressure?.stage ?? 0) > 0;
    this.shown = match.seats.map((_, seat) => {
      const felt = port.felt(match, seat);
      if (felt === null) return null;
      const was = this.shown[seat] ?? null;
      if (was === null) return heavy || felt >= SHOW_FROM ? 0 : null;
      const step = dtMs / RISE_MS;
      return was < felt ? Math.min(was + step, felt) : Math.max(was - step, felt);
    });
    port.hud.setPulses(this.shown);
    const own = match.seats[match.seat].kind === 'human' ? (this.shown[match.seat] ?? 0) : 0;
    const on = match.phase === 'aiming' && !match.paused;
    this.apply(own);
    this.phase = on && own >= HEAR_FROM ? this.phase + (dtMs * bpmOf(own)) / 60000 : 0;
    if (this.phase < 1) return;
    this.phase -= 1;
    port.audio.play('heart', { gain: 0.25 + 0.6 * own, rate: 0.96 + 0.12 * own });
    if (own >= FEEL_FROM) vibrate(port.vibration(), KICK);
  }

  private apply(own: number): void {
    const { hud, scene, calm } = this.port;
    const strain = calm() ? 0 : own;
    hud.setStrain(strain);
    scene.setNerves(strain);
  }

  /** Beginn der eigenen Aufnahme: Was macht heute nervös? Derselbe Grund wird nur einmal genannt. */
  reason(match: MatchState): string | null {
    const load = loadOf(match, match.seat);
    if (!load || (this.port.felt(match, match.seat) ?? 0) < HEAR_FROM) return null;
    const news = load.why.filter((why) => why !== 'stage' || load.why.length === 1).slice(0, 2);
    const key = `${match.seat}|${match.unitNo}|${news.join()}`;
    if (news.length === 0 || key === this.told) return null;
    this.told = key;
    return news.map((why) => this.name(why, match)).join(' · ');
  }

  private name(why: Why, { seats, seat }: MatchState): string {
    const other = seats.length === 2 ? seats[1 - seat].name : null;
    return pressureText.why[why](other);
  }

  /** Aufatmen: nach dem Knopf oder einer starken Aufnahme. */
  relieve(): void {
    this.port.audio.play('exhale', { gain: 0.7 });
    if (!this.port.calm()) this.port.scene.exhale();
  }

  /** Beim ersten Mal steht neben dem Knopf, wozu er gut ist. */
  hint(on: boolean): void {
    this.port.hud.breath.explain(on && !this.port.knows());
  }
}
