import type { PointMm } from '../rules/board';
import { ABORT_BEFORE_MS, type InputKind } from './timing';

export type HoldState = 'idle' | 'aiming' | 'holding';
export type HoldEvent =
  /** `from` ist das Ziel beim Ausholen. Was davon beim Loslassen fehlt, hat das Schwanken gekostet. */
  | { type: 'throw'; aim: PointMm; from: PointMm; holdMs: number; kind: InputKind }
  | { type: 'place'; aim: PointMm }
  | { type: 'abort' }
  /** Ausgeholt, dann weggezogen und abgehoben. */
  | { type: 'left' }
  | { type: 'none' };

const REST_MS = 120;
const REST_PX = 8;
/** So viel Weg in so kurzer Zeit ist Wegziehen. Wer das Schwanken ausgleicht, bleibt weit darunter. */
const FLICK = { px: 24, ms: 60 };
/** Weiter als das Doppelte des Schwankens zieht niemand gegen, dann ist ein neues Ziel gemeint. */
const LEAVE_SWAYS = 2;
const LEAVE_MIN_PX = 24;
/** So weit rollt kein Finger beim Abheben. */
const ROLL_PX = 60;
const TAP_MS = 250;
const TOUCH_REWIND_MS = 30;
const SLOW_MM_PER_PX = 0.55;
const FAST_MM_PER_PX = 2;
/** Ab hier gilt eine Bewegung als langsam bzw. schnell (Pixel je ms). */
const SLOW_SPEED = 0.15;
const FAST_SPEED = 1.1;
/** Weiter als bis zum Zahlenring zu zielen bringt nichts. */
export const AIM_LIMIT_MM = 215;

interface Px {
  x: number;
  y: number;
}

const distance = (a: Px, b: Px): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Zielen, Halten, Loslassen als reine Logik. Zeiten kommen aus `event.timeStamp`, Orte in CSS-Pixeln.
 * Touch zielt relativ und beginnt zu halten, sobald der Finger ruht. Maus und Tastatur halten sofort.
 */
export class HoldMachine {
  /** Eigene Empfindlichkeit aus den Einstellungen. */
  gain = 1;
  /** Ausschlag des Schwankens beim Werfer. So weit muss er gegenhalten können, ohne das Ausholen zu verlieren. */
  swayMm = 0;
  private current: HoldState = 'idle';
  private aimMm: PointMm = { x: 0, y: 0 };
  private kind: InputKind = 'touch';
  private downAt = 0;
  private downPx: Px = { x: 0, y: 0 };
  private moved = false;
  private lastPx: Px = { x: 0, y: 0 };
  private lastMoveAt = 0;
  private restPx: Px = { x: 0, y: 0 };
  private restSince = 0;
  private holdPx: Px = { x: 0, y: 0 };
  private heldSince = 0;
  private leftHoldAt = -Infinity;
  private samples: { t: number; aim: PointMm }[] = [];
  private trail: { t: number; px: Px }[] = [];
  private tappable = true;

  get state(): HoldState {
    return this.current;
  }

  get kindInUse(): InputKind {
    return this.kind;
  }

  /** Ziel beim Ausholen, ohne Ausholen das jetzige. */
  get start(): PointMm {
    return this.samples[0]?.aim ?? this.aimMm;
  }

  get aim(): PointMm {
    return this.aimMm;
  }

  setAim(p: PointMm): void {
    const r = Math.hypot(p.x, p.y);
    const k = r > AIM_LIMIT_MM ? AIM_LIMIT_MM / r : 1;
    this.aimMm = { x: p.x * k, y: p.y * k };
  }

  holdMs(t: number): number {
    return this.current === 'holding' ? Math.max(t - this.heldSince, 0) : 0;
  }

  /** `tappable` ist falsch, wenn der Finger schon vorher lag. Dann setzt schnelles Abheben kein Ziel. */
  down(px: Px, t: number, kind: InputKind, tappable = true): void {
    this.tappable = tappable;
    this.kind = kind;
    this.downAt = t;
    this.downPx = px;
    this.moved = false;
    this.lastPx = px;
    this.lastMoveAt = t;
    this.restPx = px;
    this.restSince = t;
    this.leftHoldAt = -Infinity;
    this.samples = [];
    this.current = 'aiming';
    if (kind !== 'touch') this.beginHold(t);
  }

  /** `at` ist der Punkt unter dem Mauszeiger. Fehlt er, wird relativ gezielt. */
  move(px: Px, t: number, at: PointMm | null = null): void {
    if (this.current === 'idle') return;
    if (distance(px, this.downPx) > REST_PX) this.moved = true;
    if (this.current === 'holding' && this.isLeaving(px, t)) {
      this.current = 'aiming';
      this.leftHoldAt = t;
      this.restPx = px;
      this.restSince = t;
    }
    if (this.current === 'aiming' && at) {
      this.setAim(at);
    } else {
      const speed = distance(px, this.lastPx) / Math.max(t - this.lastMoveAt, 1);
      const k = this.current === 'holding' ? 0 : Math.min(Math.max((speed - SLOW_SPEED) / (FAST_SPEED - SLOW_SPEED), 0), 1);
      const mm = (SLOW_MM_PER_PX + (FAST_MM_PER_PX - SLOW_MM_PER_PX) * k * k * (3 - 2 * k)) * this.gain;
      this.setAim({ x: this.aimMm.x + (px.x - this.lastPx.x) * mm, y: this.aimMm.y - (px.y - this.lastPx.y) * mm });
    }
    this.lastPx = px;
    this.lastMoveAt = t;
    if (this.current === 'aiming' && distance(px, this.restPx) > REST_PX) {
      this.restPx = px;
      this.restSince = t;
    }
    this.remember(t);
  }

  /** Verschiebt das Ziel mit der Tastatur. */
  nudge(dx: number, dy: number, t: number): void {
    this.setAim({ x: this.aimMm.x + dx, y: this.aimMm.y + dy });
    if (this.current !== 'idle') this.remember(t);
  }

  /** Je Bild aufrufen. Solange nicht geworfen werden darf, beginnt auch kein Halten. */
  tick(t: number, canHold: boolean): void {
    if (this.current !== 'aiming') return;
    if (!canHold) this.restSince = Math.max(this.restSince, t);
    else if (t - this.restSince >= REST_MS) this.beginHold(this.restSince + REST_MS);
  }

  up(t: number, at: PointMm | null = null): HoldEvent {
    if (this.current === 'idle') return { type: 'none' };
    const tapped = this.tappable && this.kind === 'touch' && !this.moved && t - this.downAt < TAP_MS;
    // Beim Abheben rollt der Finger oft weg. Ein Verlassen im letzten Moment zählt deshalb nicht.
    const held = this.current === 'holding' || (t - this.leftHoldAt <= TOUCH_REWIND_MS && distance(this.lastPx, this.holdPx) <= ROLL_PX);
    this.current = 'idle';
    if (tapped) {
      if (at) this.setAim(at);
      return { type: 'place', aim: this.aimMm };
    }
    if (!held) return { type: this.leftHoldAt > -Infinity ? 'left' : 'none' };
    const holdMs = t - this.heldSince;
    if (holdMs < ABORT_BEFORE_MS) return { type: 'abort' };
    if (this.kind === 'touch') this.aimMm = this.aimAt(t - TOUCH_REWIND_MS);
    return { type: 'throw', aim: this.aimMm, from: this.start, holdMs, kind: this.kind };
  }

  /** Holt aus, ohne dass etwas gedrückt bleibt. Der nächste Druck wirft. */
  latch(t: number): void {
    this.downAt = -Infinity;
    this.beginHold(t);
  }

  abort(): void {
    this.current = 'idle';
  }

  private beginHold(t: number): void {
    this.current = 'holding';
    this.heldSince = t;
    this.holdPx = this.lastPx;
    this.samples = [{ t, aim: this.aimMm }];
    this.trail = [{ t, px: this.lastPx }];
  }

  private isLeaving(px: Px, t: number): boolean {
    this.trail = this.trail.filter((point) => t - point.t <= FLICK.ms);
    // Bei langsamem Ziel braucht dasselbe Gegenhalten mehr Weg.
    const far = FLICK.px / Math.min(this.gain, 1);
    const flick = [this.lastPx, ...this.trail.map((point) => point.px)].some((from) => distance(px, from) > far);
    this.trail.push({ t, px });
    return flick || distance(px, this.holdPx) > Math.max(LEAVE_MIN_PX, (LEAVE_SWAYS * this.swayMm) / (SLOW_MM_PER_PX * this.gain));
  }

  private remember(t: number): void {
    this.samples.push({ t, aim: this.aimMm });
    if (this.samples.length > 64) this.samples.splice(1, 32);
  }

  private aimAt(t: number): PointMm {
    let found = this.samples[0]?.aim ?? this.aimMm;
    for (const sample of this.samples) {
      if (sample.t <= t) found = sample.aim;
    }
    return found;
  }
}
