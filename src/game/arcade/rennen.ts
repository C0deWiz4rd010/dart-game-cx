import { Game, STEP_S, clamp, type Pad } from './core';
import { CANS, CAR, FINISH, HALF_M, LANES, PACE, POST_R, ROADSIDE, SCENES, STAGE, TRAFFIC, pieceAt, type Scene, type Traffic } from './rennStrecke';

/** Höchsttempo in m/s, ohne und mit Turbo. Auf dem Tacho steht das Vierfache, wie es sich für einen Automaten gehört. */
export const TOP = 68;
export const TURBO_TOP = 92;
export const KMH = 4;
const OFFROAD_TOP = 24;
const OWN_R = 0.95;
const OWN_LONG = 4.2;
/** Zeit zum Start und an jeder Zwischenmarke. */
export const START_S = 33;
export const EXTRA_S = [20, 20, 20, 21, 22] as const;
/** Windschatten: so weit hinter einem Wagen und so genau dahinter. */
const DRAFT = { far: 34, off: 0.17 } as const;
/** Knapp vorbei heißt: so viel Luft in Metern. */
const NEAR_M = 1.15;
const TURBO_S = 2.6;
const TICK_S = 0.5;

export type RennNews =
  | { id: 'mark'; seconds: number; scene: Scene; isNew: boolean }
  | { id: 'near'; combo: number; points: number }
  | { id: 'can' }
  | { id: 'turbo' }
  | { id: 'bump' }
  | { id: 'crash' }
  | { id: 'finish'; bonus: number }
  | { id: 'out' };

export interface Rover extends Traffic {
  at: number;
  x: number;
  /** Man war schon neben ihm. */
  isPassed: boolean;
}

/** Weg einer früheren Fahrt, alle halbe Sekunde Meter und Spur in einer Zahl. */
export type Ghost = readonly number[];
const packed = (at: number, x: number): number => Math.round(at) * 16 + clamp(Math.round((x + 1.5) * 5), 0, 15);
const opened = (value: number): { at: number; x: number } => ({ at: Math.floor(value / 16), x: (value % 16) / 5 - 1.5 });

/** Rennsitz „Turbo 3000“: durch Stadt, Hafen und Berge gegen die Uhr. Strecke und Verkehr sind immer gleich. */
export class Rennen extends Game {
  at = 0;
  x = 0;
  speed = 0;
  /** Einschlag −1 bis 1. */
  steer = 0;
  clock = START_S;
  /** Vorrat 0 bis 1. */
  turbo = 0.35;
  isTurbo = false;
  /** Im Windschatten. */
  isDrafting = false;
  /** Dreher nach einem Unfall, zählt auf 0 herunter. */
  spin = 0;
  /** Dreht sich einmal ganz herum statt nur zu schlingern. */
  isCrash = false;
  spinWay: 1 | -1 = 1;
  combo = 0;
  /** Vor dem Start leuchtet die Ampel. */
  ready = 2.4;
  isDone = false;
  readonly rovers: Rover[] = TRAFFIC.map((car) => ({ ...car, at: car.from, x: LANES[car.lane], isPassed: false }));
  private readonly taken = new Set<number>();
  private readonly trace: number[] = [];
  private marks = 0;
  private comboS = 0;
  private bonus = 0;
  private news: RennNews[] = [];
  private driven = 0;
  private coast = 1.6;

  constructor(readonly isEasy: boolean, readonly ghost: Ghost = [], readonly ghostName = '', private readonly pilot?: { pad(game: Rennen): Pad }) {
    super();
    this.lives = null;
    if (isEasy) this.clock += 12;
  }

  get scene(): Scene {
    return pieceAt(this.at).scene;
  }

  get path(): Ghost {
    return this.trace;
  }

  /** Wo der Geist gerade fährt. */
  get rival(): { at: number; x: number } | null {
    const { ghost } = this;
    const u = this.driven / TICK_S;
    const i = Math.floor(u);
    if (i + 1 >= ghost.length) return null;
    const [a, b] = [opened(ghost[i]), opened(ghost[i + 1])];
    return { at: a.at + (b.at - a.at) * (u - i), x: a.x + (b.x - a.x) * (u - i) };
  }

  isTaken(can: number): boolean {
    return this.taken.has(can);
  }

  takeNews(): RennNews[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  protected tick(own: Pad): void {
    const pad = own.demo && this.pilot ? this.pilot.pad(this) : own;
    if (this.ready > 0) {
      const was = Math.ceil(this.ready / 0.6);
      this.ready -= STEP_S;
      if (Math.ceil(this.ready / 0.6) !== was) this.cue(this.ready > 0 ? 'warn' : 'start');
      this.speed = 0;
      return;
    }
    if (this.isDone) return this.rollOut();
    if (this.driven >= this.trace.length * TICK_S) this.trace.push(packed(this.at, this.x));
    this.driven += STEP_S;
    this.traffic();
    this.drive(pad);
    this.touch();
    this.count();
  }

  /** Nach dem Ziel oder dem Ablauf rollt der Wagen aus. */
  private rollOut(): void {
    this.speed = Math.max(this.speed - 34 * STEP_S, 0);
    this.at += this.speed * STEP_S;
    this.x += (0 - this.x) * STEP_S * 1.5;
    this.steer *= 0.9;
    this.traffic();
    if ((this.coast -= STEP_S) <= 0) this.end();
  }

  private drive(pad: Pad): void {
    // Tasten schlagen weich ein, das Lenkrad gilt sofort.
    const wanted = pad.point ? clamp(pad.point.x, -1, 1) : pad.x;
    this.steer += (wanted - this.steer) * Math.min(STEP_S * (pad.point ? 22 : 11), 1);
    this.spin = Math.max(this.spin - STEP_S, 0);
    const isOut = Math.abs(this.x) > 1.06;
    const wants = pad.a && this.turbo > (this.isTurbo ? 0 : 0.12) && this.spin === 0;
    if (wants && !this.isTurbo) {
      this.news.push({ id: 'turbo' });
      this.cue('bonus');
    }
    this.isTurbo = wants;
    if (this.isTurbo) this.turbo = Math.max(this.turbo - STEP_S / TURBO_S, 0);
    const top = isOut ? OFFROAD_TOP : this.isTurbo ? TURBO_TOP : this.isDrafting ? TOP + 6 : TOP;
    const pull = this.spin > 0 ? 0 : this.isTurbo ? 46 : 27 * (1 - (this.speed / (TOP + 14)) ** 2) + 3;
    if (this.speed > top) this.speed = Math.max(this.speed - (isOut ? 62 : 20) * STEP_S, top);
    else this.speed = Math.min(this.speed + pull * STEP_S, top);
    if (pad.b) this.speed = Math.max(this.speed - 70 * STEP_S, 0);
    const share = this.speed / TOP;
    const { curve } = pieceAt(this.at);
    // In der Kurve drückt es nach außen, mit dem Quadrat des Tempos.
    const drift = -curve * 0.235 * share * share * (this.isEasy ? 0.75 : 1);
    this.x = clamp(this.x + (this.steer * (0.35 + 1.3 * Math.min(share, 1.15)) * Math.min(share * 3, 1) * (this.spin > 0 ? 0.2 : 1) + drift) * STEP_S, -2.6, 2.6);
    this.at += this.speed * STEP_S;
  }

  private traffic(): void {
    let ahead: Rover | null = null;
    for (const car of this.rovers) {
      // Weit weg steht der Verkehr still, so trifft jede Fahrt dieselben Wagen an derselben Stelle.
      const gap = car.at - this.at;
      if (gap > 260 || gap < -40) continue;
      // Wer hinter einem ist, fährt nicht durch einen hindurch.
      const isBehind = gap < 0 && gap > -12 && Math.abs(car.x - this.x) < 0.4;
      car.at += (isBehind ? Math.min(PACE, this.speed) : PACE) * STEP_S;
      const to = car.shift && (gap < car.shift.near || car.x !== LANES[car.lane]) ? LANES[car.shift.to] : LANES[car.lane];
      car.x += clamp(to - car.x, -0.55 * STEP_S, 0.55 * STEP_S);
      if (gap > 0 && gap < DRAFT.far && Math.abs(car.x - this.x) < DRAFT.off && (!ahead || car.at < ahead.at)) ahead = car;
    }
    this.isDrafting = ahead !== null && this.speed > 40 && this.spin === 0;
    if (this.isDrafting && !this.isTurbo) this.turbo = Math.min(this.turbo + STEP_S * 0.34, 1);
  }

  private touch(): void {
    for (const car of this.rovers) {
      const { r, long } = CAR[car.kind];
      const gap = car.at - this.at;
      if (gap < -30 || gap > 30) continue;
      const side = Math.abs(car.x - this.x) * HALF_M - r - OWN_R;
      if (gap > 0 && gap < (long + OWN_LONG) / 2 && side < 0 && this.speed > PACE) this.bump(car);
      if (!car.isPassed && gap < -1) {
        car.isPassed = true;
        this.pass(side);
      }
    }
    CANS.forEach((can, i) => {
      if (this.taken.has(i) || Math.abs(can.at - this.at) > 3 || Math.abs(can.x - this.x) * HALF_M > 1.7) return;
      this.taken.add(i);
      this.turbo = Math.min(this.turbo + 0.5, 1);
      this.bonus += 100;
      this.news.push({ id: 'can' });
      this.cue('pick');
    });
    if (Math.abs(this.x) < 1.1 || this.spin > 0) return;
    const was = this.at - this.speed * STEP_S;
    const post = ROADSIDE.find(({ at, x, kind }) => at > was && at <= this.at && Math.abs(x - this.x) * HALF_M < (POST_R[kind] ?? -9) + OWN_R * 0.8);
    if (!post) return;
    this.spin = 1.1;
    this.isCrash = true;
    this.spinWay = this.x > 0 ? 1 : -1;
    this.speed = 0;
    // Zurück auf die Straße, sonst hinge man am nächsten Baum gleich wieder.
    this.x = Math.sign(this.x) * 0.8;
    this.combo = 0;
    this.news.push({ id: 'crash' });
    this.cue('bigBoom');
  }

  private bump(car: Rover): void {
    this.speed = PACE * 0.55;
    this.at = Math.min(this.at, car.at - (CAR[car.kind].long + OWN_LONG) / 2);
    this.spin = 0.55;
    this.isCrash = false;
    this.spinWay = this.x > car.x ? 1 : -1;
    this.combo = 0;
    this.news.push({ id: 'bump' });
    this.cue('hurt');
  }

  /** Überholt. Je knapper, desto besser, und jede knappe Sache in Folge zählt mehr. */
  private pass(side: number): void {
    if (this.spin > 0) return;
    this.bonus += 50;
    if (side > NEAR_M || side < 0) return;
    this.combo = Math.min(this.combo + 1, 9);
    this.comboS = 4.5;
    const points = 100 * this.combo;
    this.bonus += points;
    this.turbo = Math.min(this.turbo + 0.16, 1);
    this.news.push({ id: 'near', combo: this.combo, points });
    this.cue('line');
  }

  private count(): void {
    if (this.combo > 0 && (this.comboS -= STEP_S) <= 0) this.combo = 0;
    const was = this.clock;
    this.clock = Math.max(this.clock - STEP_S, 0);
    if (this.clock < 5 && Math.ceil(this.clock) !== Math.ceil(was) && this.clock > 0) this.cue('warn');
    const mark = Math.floor(this.at / STAGE);
    if (mark > this.marks) {
      this.marks = mark;
      this.level = Math.min(mark + 1, 6);
      if (this.at >= FINISH) return this.finish();
      const seconds = EXTRA_S[mark - 1];
      this.clock += seconds;
      this.news.push({ id: 'mark', seconds, scene: SCENES[Math.floor(mark / 2)], isNew: mark % 2 === 0 });
      this.cue('level');
    }
    this.score = Math.floor(this.at) + this.bonus;
    if (this.clock > 0) return;
    this.isDone = true;
    this.news.push({ id: 'out' });
    this.cue('hurt');
  }

  private finish(): void {
    const bonus = Math.round(this.clock * 10) * 40;
    this.bonus += bonus;
    this.score = FINISH + this.bonus;
    this.isDone = true;
    this.trace.push(packed(FINISH, this.x));
    this.news.push({ id: 'finish', bonus });
    this.cue('bigBoom');
  }
}

/** Liest einen gespeicherten Weg. Zurück geht es nie, alles andere ist Unsinn. */
export const parseGhost = (value: unknown): Ghost | undefined => {
  if (!Array.isArray(value) || value.length < 4 || value.length > 600) return undefined;
  const list = value as unknown[];
  const isSound = list.every((n, i) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= (FINISH + 200) * 16 && (i === 0 || Math.floor(n / 16) >= Math.floor((list[i - 1] as number) / 16)));
  return isSound ? (list as number[]) : undefined;
};
