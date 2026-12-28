import type { VenueId } from '../bar/sites';

// Lichtregie: Der Raum wird vor der Entscheidung dunkler und geht danach warm auf. Reine Rechnung, die Farben legt `room.ts` auf die Wände.

export type Rgb = [r: number, g: number, b: number];

/** So dunkel wird der Raum höchstens, leicht ins Blaue. Scheibe, Hand und Figuren behalten ihr Licht. */
const DIM: Rgb = [0.4, 0.42, 0.52];
const WARM: Rgb = [0.42, 0.24, 0.06];
/** So lange dauert der ganze Weg von hell nach dunkel. */
export const DIM_MS = 700;
export const WARM_MS = 1900;
const PULSE_HZ = 1.6;
/** So schnell werden die Wände ruhig, sobald jemand ausholt. */
const FADE_MS = 400;

/** Zwei Farben je Ort, die sich beim Jubel abwechseln. In der Kneipe sind es die beiden Leuchtschriften. */
const PULSE: Record<VenueId, readonly [Rgb, Rgb]> = {
  kneipe: [[0.6, 0.24, 0.1], [0.14, 0.42, 0.3]],
  halle: [[0.42, 0.3, 0.75], [0.6, 0.44, 0.16]],
  spielhalle: [[0.75, 0.2, 0.6], [0.2, 0.6, 0.6]],
  palast: [[0.6, 0.42, 0.14], [0.55, 0.14, 0.34]],
  hafen: [[0.6, 0.34, 0.1], [0.1, 0.36, 0.5]],
  zelt: [[0.62, 0.42, 0.12], [0.5, 0.16, 0.12]]
};

/** Kerzenschein: kaum Blau, nur ein Drittel so hell. */
const CANDLE: Rgb = [0.46, 0.27, 0.13];
const wobble = (t: number): number => 0.5 * Math.sin(t * 5.1) + 0.3 * Math.sin(t * 8.3 + 1) + 0.2 * Math.sin(t * 13.7 + 2);

const ease = (k: number): number => k * k * (3 - 2 * k);

export class StageLight {
  /** 0 = wie immer, 1 = ganz dunkel. */
  tension = 0;
  /** Druck auf den, der wirft. Macht den Raum ebenfalls dunkler, aber nie so sehr wie die Entscheidung. */
  strain = 0;
  /** Stromausfall: Nur Kerzen brennen. */
  candle = false;
  private candleLevel = 0;
  private flicker = 0;
  private level = 0;
  private warmMs = 0;
  private beat = 0;
  private pulse = 0;

  /** Wie dunkel und still es werden soll. */
  get gloom(): number {
    return this.warmMs > 0 ? this.tension : Math.max(this.tension, 0.7 * this.strain);
  }

  /** Die Entscheidung ist gefallen. */
  glow(): void {
    this.tension = 0;
    this.warmMs = WARM_MS;
  }

  /** Licht aus, ohne Übergang. Nur zusammen mit einem Schnitt der Kamera. */
  blackout(): void {
    this.level = this.tension = 1;
  }

  reset(): void {
    this.tension = this.strain = this.level = this.warmMs = this.pulse = 0;
  }

  /** Wie hell die Lampen auf Scheibe und Figuren noch sind, 1 ist wie immer. */
  get lamps(): number {
    return 1 - this.candleLevel * (0.42 - 0.05 * wobble(this.flicker));
  }

  /** Wie viel Strom noch fließt: 1 wie immer, 0 bei Kerzenschein. */
  get mains(): number {
    return 1 - this.candleLevel;
  }

  /** Strom weg oder wieder da. Mit `now` ohne Übergang. */
  setCandle(on: boolean, now = false): void {
    this.candle = on;
    if (now) this.candleLevel = on ? 1 : 0;
  }

  /** `steady`, solange jemand zielt: Dann klingt nur der Jubel aus, sonst ändert sich nichts. */
  update(dtMs: number, cheer: number, steady: boolean): void {
    this.pulse = steady ? Math.max(this.pulse - dtMs / FADE_MS, 0) : cheer;
    this.beat = this.pulse > 0 ? this.beat + dtMs / 1000 : 0;
    // Kerzen flackern weiter, aber langsam und nur ein wenig. Beim Zielen stehen sie still.
    if (!steady) this.flicker += dtMs / 1000;
    this.candleLevel += ((this.candle ? 1 : 0) - this.candleLevel) * (1 - Math.exp(-dtMs / 130));
    if (steady) return;
    // Nach dem Treffer kommt das Licht schneller zurück, als es gegangen ist.
    const goal = this.gloom;
    const step = dtMs / (this.warmMs > 0 ? DIM_MS / 2 : DIM_MS);
    this.level = this.level < goal ? Math.min(this.level + step, goal) : Math.max(this.level - step, goal);
    this.warmMs = Math.max(this.warmMs - dtMs, 0);
  }

  /** Farbe, mit der die Bilder der Wände malgenommen werden. Zwei weiche Wellen je Sekunde, nie ein Blitz. */
  walls(site: VenueId): Rgb {
    const dark = ease(this.level);
    const warm = Math.sin(Math.PI * Math.sqrt(this.warmMs / WARM_MS)) ** 2;
    const wave = this.pulse * (0.5 - 0.5 * Math.cos(this.beat * PULSE_HZ * 2 * Math.PI));
    const tint = PULSE[site][Math.floor(this.beat * PULSE_HZ) % 2];
    const candle = CANDLE.map((share) => 1 + (share * (1 + 0.12 * wobble(this.flicker)) - 1) * this.candleLevel);
    return [0, 1, 2].map((i) => candle[i] * (1 + (DIM[i] - 1) * dark) * (1 + WARM[i] * warm + tint[i] * wave)) as Rgb;
  }
}
