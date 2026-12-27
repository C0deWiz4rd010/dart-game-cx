import type { Mood } from '../Crowd';

/** Die sieben Bilder eines Fans, in der Reihenfolge von tools/crowd/fans.mjs. */
export const FRAME = { rest: 0, tense: 1, open: 2, shut: 3, up: 4, wild: 5, down: 6 } as const;
export type Frame = (typeof FRAME)[keyof typeof FRAME];

export type Moods = Record<Mood, number>;

type Act = 'rest' | 'tense' | 'clap' | 'cheer' | 'down';

/** So lange dauert der Übergang von Bild zu Bild. */
const BLEND_MS: Record<Act, number> = { rest: 220, tense: 220, clap: 60, cheer: 90, down: 200 };

/**
 * Was ein einzelner Fan gerade tut. Reine Rechnung, damit niemand im Gleichschritt jubelt:
 * Jeder bemerkt etwas nach seiner eigenen Schrecksekunde, hält verschieden lange durch und klatscht in seinem eigenen Takt.
 */
export class FanBrain {
  from: Frame = FRAME.rest;
  to: Frame = FRAME.rest;
  /** 0 zeigt `from`, 1 zeigt `to`. */
  blend = 1;
  /** Hüpfer in Metern und Neigung zur Seite. */
  lift = 0;
  lean = 0;
  private act: Act = 'rest';
  private wanted: Act = 'rest';
  private waitMs = 0;
  private stepMs = 0;
  private blendMs = 200;
  /** Läuft bei allen gleich, danach wird geschunkelt. */
  private beat = 0;
  private clock: number;
  private whimMs: number;
  private whim: Act | null = null;

  /** `who`: Zufallszahl der Person, `delayMs`: So lange braucht eine Welle bis zu ihrem Platz. */
  constructor(private readonly who: number, private readonly delayMs: number, private readonly random: () => number = Math.random) {
    this.clock = who * 9000;
    this.whimMs = 1500 + who * 14000;
  }

  update(dtMs: number, moods: Moods, calm: boolean): void {
    if (calm) {
      Object.assign(this, { from: FRAME.rest, to: FRAME.rest, blend: 1, lift: 0, lean: 0, act: 'rest', wanted: 'rest', whim: null });
      return;
    }
    this.clock += dtMs;
    this.beat += dtMs;
    this.decide(dtMs, moods);
    this.blend = Math.min(1, this.blend + dtMs / this.blendMs);
    this.stepMs -= dtMs;
    if (this.stepMs <= 0) this.step();
    this.move(dtMs, moods);
  }

  /** Was die Stimmung im Saal von dieser Person verlangt. */
  private wish({ cheer, clap, hush, slump }: Moods): Act {
    const { who } = this;
    if (slump > 0.35 + who * 0.3) return 'down';
    if (cheer > 0.12 + who * 0.6) return 'cheer';
    if (Math.max(clap, cheer) > 0.15 + ((who * 7) % 1) * 0.6) return 'clap';
    if (hush > 0.25 + who * 0.4) return 'tense';
    return this.whim ?? 'rest';
  }

  private decide(dtMs: number, moods: Moods): void {
    this.whimMs -= dtMs;
    if (this.whimMs <= 0) {
      // Zwischendurch lebt jeder für sich: kurz klatschen, winken, gespannt schauen.
      this.whim = this.whim ? null : (['clap', 'tense', 'cheer', 'tense'] as const)[Math.floor(this.random() * 4)];
      this.whimMs = this.whim ? 700 + this.random() * 1300 : 5000 + this.random() * 16000;
    }
    const wish = this.wish(moods);
    if (wish !== this.wanted) {
      this.wanted = wish;
      // Zurück zur Ruhe geht es langsam und jeder für sich.
      this.waitMs = wish === 'rest' ? 200 + this.random() * 1100 : this.delayMs + this.random() * 160;
    }
    if (this.wanted === this.act) return;
    this.waitMs -= dtMs;
    if (this.waitMs > 0) return;
    this.act = this.wanted;
    this.stepMs = 0;
  }

  private step(): void {
    const { act, who, to } = this;
    const show = (frame: Frame, ms: number): void => {
      this.stepMs = ms;
      if (frame === to) return;
      this.from = to;
      this.to = frame;
      this.blend = 0;
      this.blendMs = BLEND_MS[act];
    };
    if (act === 'clap') return show(to === FRAME.open ? FRAME.shut : FRAME.open, 130 + who * 60);
    if (act === 'cheer') return show(to === FRAME.up ? FRAME.wild : FRAME.up, 260 + who * 260 + this.random() * 140);
    show(act === 'down' ? FRAME.down : act === 'tense' ? FRAME.tense : FRAME.rest, 400);
  }

  private move(dtMs: number, { cheer, clap, hush }: Moods): void {
    const { act, who, clock, beat } = this;
    const hop = act === 'cheer' ? 0.1 * (0.45 + 0.55 * cheer) * Math.abs(Math.sin((clock / 1000) * (5.4 + who * 1.8))) : act === 'clap' ? 0.012 * Math.abs(Math.sin(clock / 160)) : 0;
    // Beim Klatschen schunkeln alle im selben Takt, sonst tritt jeder für sich von einem Bein aufs andere.
    const own = Math.sin((clock / 1000) * (0.5 + 0.5 * who) + who * 40) * 0.022 * (1 - hush);
    const k = 1 - Math.exp(-dtMs / 90);
    this.lift += (hop - this.lift) * k;
    this.lean += ((act === 'cheer' ? 0.05 * Math.sin((clock / 1000) * 3.1) : act === 'clap' ? 0.045 * clap * Math.sin(beat / 420) : own) - this.lean) * k;
  }
}
