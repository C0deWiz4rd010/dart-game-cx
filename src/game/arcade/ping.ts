import type { Rng } from '../rules/rng';
import { Game, STEP_S, clamp, type Pad } from './core';

/** Runder Tisch: Mitte 0/0, y zeigt zu einem selbst. Jeder hütet einen Halbkreis. */
export const RING = 100;
/** Auf diesem Kreis laufen die Schläger. */
export const TRACK_R = 92;
export const BALL_R = 4;
export const BULL_R = 13;
/** Halbe Breite des Schlägers im Bogenmaß. */
export const REACH = 0.25;
/** Links und rechts sitzt ein fester Pfosten, dort prallt der Ball immer ab. */
export const POST = 0.13;
export const TO_WIN = 5;
export const TO_WIN_DUO = 7;
/** Mehr als dreifach wird ein Ball nicht. */
export const MOST = 3;
const START_V = 118;
const TOP_V = 300;
const WAIT_S = 0.9;

export const GHOSTS = ['blinki', 'pongo', 'dioda', 'klicker', 'kern'] as const;
export type GhostId = (typeof GHOSTS)[number];
interface Style {
  /** Bogenmaß je Sekunde. */
  speed: number;
  /** So weit verschätzt er sich. */
  miss: number;
  /** Sekunden zwischen zwei Blicken auf den Ball. */
  nap: number;
  /** Wie gern er mit der Kante schlägt. */
  edge: number;
}
export const GHOST_STYLES: Record<GhostId, Style> = {
  blinki: { speed: 1.5, miss: 0.34, nap: 0.42, edge: 0.2 },
  pongo: { speed: 2, miss: 0.27, nap: 0.32, edge: 0.45 },
  dioda: { speed: 2.5, miss: 0.21, nap: 0.24, edge: 0.55 },
  klicker: { speed: 3, miss: 0.165, nap: 0.18, edge: 0.7 },
  kern: { speed: 3.6, miss: 0.13, nap: 0.13, edge: 0.8 }
};

export type PingNews =
  | { id: 'hit'; angle: number; by: 'du' | 'er' | 'pfosten' }
  | { id: 'bull'; value: number }
  | { id: 'goal'; by: 'du' | 'er'; value: number; angle: number }
  | { id: 'set'; level: number }
  | { id: 'end'; by: 'du' | 'er' };

/** Winkel, bei dem ein Strahl den Kreis der Schläger trifft. */
export const exitAngle = (x: number, y: number, vx: number, vy: number): number => {
  const v = Math.hypot(vx, vy) || 1;
  const [dx, dy] = [vx / v, vy / v];
  const b = x * dx + y * dy;
  const t = -b + Math.sqrt(Math.max(b * b - (x * x + y * y) + TRACK_R * TRACK_R, 0));
  return Math.atan2(y + dy * t, x + dx * t);
};

/** Ein Schläger, den der Automat führt. `side` 1 ist unten. */
export class Reflex {
  private goal: number;
  private rest = 0;

  constructor(private readonly style: Style, private readonly rng: Rng, private readonly side: 1 | -1) {
    this.goal = (side * Math.PI) / 2;
  }

  move(own: number, { x, y, vx, vy }: Ball, hurry = 1): number {
    const { speed, miss, nap, edge } = this.style;
    if ((this.rest -= STEP_S) <= 0) {
      this.rest = nap * (0.7 + this.rng.next() * 0.6);
      const comes = Math.sign(vy) === this.side || Math.sign(y) === this.side;
      const at = exitAngle(x, y, vx, vy);
      const off = (this.rng.next() + this.rng.next() - 1) * miss;
      this.goal = comes && Math.sign(at) === this.side ? at + off + (this.rng.next() < edge ? (this.rng.next() < 0.5 ? -1 : 1) * REACH * 0.6 : 0) : (this.side * Math.PI) / 2 + off;
    }
    return own + clamp(this.goal - own, -speed * hurry * STEP_S, speed * hurry * STEP_S);
  }
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Drall: So viel Bogenmaß je Sekunde biegt er ab. */
  spin: number;
}

const keep = (angle: number, side: 1 | -1): number => side * clamp(Math.abs(angle), POST + REACH * 0.8, Math.PI - POST - REACH * 0.8);

/** „Ping“: Wer den Ball durch das Bull spielt, macht ihn wertvoller, bis zum Dreifachen. */
export class Ping extends Game {
  readonly ball: Ball = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
  /** Winkel der Schläger. Der eigene liegt unten, also über null. */
  own = Math.PI / 2;
  foe = -Math.PI / 2;
  mine = 0;
  theirs = 0;
  value = 1;
  wait = WAIT_S;
  rally = 0;
  private wasInBull = false;
  private news: PingNews[] = [];
  private ownWay = 0;
  private foeWay = 0;
  private reflex: Reflex;
  private readonly demo: Reflex;

  constructor(private readonly rng: Rng, readonly isEasy: boolean, override readonly forTwo = false) {
    super();
    this.lives = null;
    this.reflex = new Reflex(GHOST_STYLES.blinki, rng, -1);
    this.demo = new Reflex(GHOST_STYLES.klicker, rng, 1);
    this.serve(rng.next() < 0.5 ? 1 : -1);
  }

  get ghost(): GhostId {
    return GHOSTS[(this.level - 1) % GHOSTS.length];
  }

  /** Wer gerade verloren hat. */
  get beaten(): GhostId {
    return GHOSTS[(this.level + GHOSTS.length - 2) % GHOSTS.length];
  }

  get goal(): number {
    return this.forTwo ? TO_WIN_DUO : TO_WIN;
  }

  takeNews(): PingNews[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  private serve(to: 1 | -1): void {
    const angle = (to * Math.PI) / 2 + (this.rng.next() - 0.5) * 1.1;
    const v = START_V * (1 + Math.min(this.level - 1, 9) * 0.05) * (this.isEasy ? 0.8 : 1);
    Object.assign(this.ball, { x: 0, y: 0, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, spin: 0 });
    this.wait = WAIT_S;
    this.value = 1;
    this.rally = 0;
    this.wasInBull = true;
  }

  /** Der Finger gibt die Stelle vor, Tasten schieben. */
  private steer(now: number, side: 1 | -1, pad: Pick<Pad, 'x' | 'point'>): number {
    if (pad.point) return keep(now + clamp(side * Math.acos(clamp(pad.point.x / TRACK_R, -1, 1)) - now, -9 * STEP_S, 9 * STEP_S), side);
    // Rechts heißt rechts, egal auf welcher Seite man sitzt.
    return keep(now - side * pad.x * 3.6 * STEP_S, side);
  }

  protected tick(pad: Pad): void {
    const [own, foe] = [this.own, this.foe];
    this.own = pad.demo ? keep(this.demo.move(own, this.ball), 1) : this.steer(own, 1, pad);
    this.foe = this.forTwo && !pad.demo ? this.steer(foe, -1, pad.second ?? { x: 0, point: null }) : keep(this.reflex.move(foe, this.ball, (this.isEasy ? 0.8 : 1) * (1 + Math.floor((this.level - 1) / GHOSTS.length) * 0.25)), -1);
    this.ownWay = this.ownWay * 0.8 + ((this.own - own) / STEP_S) * 0.2;
    this.foeWay = this.foeWay * 0.8 + ((this.foe - foe) / STEP_S) * 0.2;
    if (this.wait > 0) {
      this.wait -= STEP_S;
      if (this.wait <= 0) this.cue('start');
      return;
    }
    // In kleinen Schritten, sonst spränge ein schneller Ball durch den Schläger.
    const steps = Math.ceil((Math.hypot(this.ball.vx, this.ball.vy) * STEP_S) / 2);
    for (let i = 0; i < steps && this.wait <= 0 && !this.over; i += 1) this.roll(STEP_S / steps);
  }

  private roll(dt: number): void {
    const { ball } = this;
    if (ball.spin !== 0) {
      const [c, s] = [Math.cos(ball.spin * dt), Math.sin(ball.spin * dt)];
      [ball.vx, ball.vy] = [ball.vx * c - ball.vy * s, ball.vx * s + ball.vy * c];
      ball.spin *= 1 - dt * 1.4;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const far = Math.hypot(ball.x, ball.y);
    const isInBull = far < BULL_R;
    if (isInBull && !this.wasInBull && this.value < MOST) {
      this.value += 1;
      this.news.push({ id: 'bull', value: this.value });
      this.cue('bonus');
    }
    this.wasInBull = isInBull;
    const isOutward = ball.x * ball.vx + ball.y * ball.vy > 0;
    if (far >= TRACK_R - BALL_R && far < TRACK_R + 3 && isOutward) this.meet(Math.atan2(ball.y, ball.x));
    else if (far > RING + BALL_R) this.point(ball.y > 0 ? 'er' : 'du', Math.atan2(ball.y, ball.x));
  }

  private meet(angle: number): void {
    const [paddle, way] = angle > 0 ? [this.own, this.ownWay] : [this.foe, this.foeWay];
    const isPost = Math.abs(angle) < POST || Math.PI - Math.abs(angle) < POST;
    const off = angle - paddle;
    const reach = REACH * (this.isEasy && angle > 0 ? 1.35 : 1) + BALL_R / TRACK_R;
    if (!isPost && Math.abs(off) > reach) return;
    const { ball } = this;
    const v = Math.min(Math.hypot(ball.vx, ball.vy) * (isPost ? 1 : 1.045), TOP_V);
    // Spiegeln an der Wand, dazu lenkt die Kante des Schlägers ab.
    const [nx, ny] = [-Math.cos(angle), -Math.sin(angle)];
    const dot = ball.vx * nx + ball.vy * ny;
    const mirror = Math.atan2(ball.vy - 2 * dot * ny, ball.vx - 2 * dot * nx);
    const inward = Math.atan2(ny, nx);
    let turn = mirror - inward;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    // Am Pfosten immer etwas zur Seite, sonst pendelte der Ball ewig zwischen beiden.
    const out = inward + (isPost ? turn * 0.6 + (this.rng.next() < 0.5 ? -1 : 1) * 0.3 : clamp(turn * 0.45 - (off / reach) * 0.85, -1.15, 1.15));
    Object.assign(ball, { x: Math.cos(angle) * (TRACK_R - BALL_R - 0.1), y: Math.sin(angle) * (TRACK_R - BALL_R - 0.1), vx: Math.cos(out) * v, vy: Math.sin(out) * v, spin: isPost ? 0 : clamp(way * 0.42, -1.5, 1.5) });
    this.rally += 1;
    this.news.push({ id: 'hit', angle, by: isPost ? 'pfosten' : angle > 0 ? 'du' : 'er' });
    this.cue(isPost ? 'block' : 'punch');
    if (angle > 0 && !isPost && !this.forTwo) this.score += 5 * this.level;
  }

  private point(by: 'du' | 'er', angle: number): void {
    if (by === 'du') this.mine += this.value;
    else this.theirs += this.value;
    this.news.push({ id: 'goal', by, value: this.value, angle });
    this.cue(by === 'du' ? 'bigBoom' : 'hurt');
    if (by === 'du' && !this.forTwo) this.score += this.value * 100 * this.level;
    if (Math.max(this.mine, this.theirs) < this.goal) return this.serve(by === 'du' ? -1 : 1);
    if (this.forTwo || by === 'er') {
      this.news.push({ id: 'end', by });
      this.end();
      return;
    }
    this.score += 500 * this.level + Math.max(this.goal - this.theirs, 0) * 50 * this.level;
    this.level += 1;
    [this.mine, this.theirs] = [0, 0];
    this.news.push({ id: 'set', level: this.level });
    this.cue('level');
    this.reflex = new Reflex(GHOST_STYLES[this.ghost], this.rng, -1);
    this.serve(-1);
    this.wait = 2.4;
  }
}
