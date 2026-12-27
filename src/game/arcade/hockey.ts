import type { Rng } from '../rules/rng';
import { Game, STEP_S, clamp, type Pad } from './core';
import { HOCKEY_RIVALS, Hand, STYLES, TABLE, type Body, type HockeyRival, type Style } from './hockeyRivals';

export const GOALS = 7;
/** Nach so vielen Toren kommt einmal ein zweiter Puck dazu. */
export const DOUBLE_AT = 6;
/** So lange darf der Puck auf einer Seite liegen, wie im echten Regelwerk. */
export const HOLD_S = 7;
const PAUSE_S = 1.3;
/** Näher an die Mitte reicht kein Arm von der anderen Seite. */
const REACH_Z = 11;
const FASTEST = 430;
const SLIDE = 0.26;
const PARTS = 6;
/** Tempo der eigenen Hand: mit Finger oder Maus, mit Tasten und mit Schub. */
const HAND = { point: 560, keys: 165, boost: 300 } as const;

export type Side = 'du' | 'gegner';
export type HockeyNews =
  | { id: 'goal'; by: Side; isOwn: boolean; mine: number; theirs: number }
  | { id: 'save'; by: Side }
  | { id: 'post' }
  | { id: 'double' }
  | { id: 'hold'; by: Side }
  | { id: 'end'; by: Side };

export interface Puck extends Body {
  key: number;
  /** Wer den Puck selbst Richtung eigenes Tor geschlagen hat. Ein Abpraller beim Abwehren zählt nicht. */
  slip: Side | null;
  /** Kurz nach einem Treffer, für den Lichtblitz. */
  flash: number;
}
export interface Mallet extends Body {
  /** Stärke des letzten Treffers, klingt ab. */
  hit: number;
}

/** Gegen wen es geht. `duo` heißt: zwei Leute an einem Gerät. */
export type HockeyFoe = HockeyRival | 'duo';

const mallet = (z: number): Mallet => ({ x: 0, z, vx: 0, vz: 0, hit: 0 });

/** Lufthockey „Luftnummer“. Wer zuerst sieben Tore hat, gewinnt. */
export class Hockey extends Game {
  override readonly forTwo: boolean;
  readonly pucks: Puck[] = [];
  readonly own = mallet(TABLE.z - 24);
  readonly rival = mallet(24 - TABLE.z);
  mine = 0;
  theirs = 0;
  /** So lange ruht das Spiel vor dem Anstoß. */
  pause = PAUSE_S;
  /** So lange liegt der Puck schon auf einer Seite. */
  held = 0;
  heldBy: Side = 'du';
  private readonly brain: Hand | null;
  /** Spielt im Stand für die eigene Seite. */
  private readonly ghost: Hand;
  private hadDouble = false;
  private keys = 0;
  private news: HockeyNews[] = [];
  private readonly style: Style | null;

  constructor(rng: Rng, easy: boolean, readonly foe: HockeyFoe = 'heinz') {
    super();
    this.lives = null;
    this.forTwo = foe === 'duo';
    this.level = foe === 'duo' ? 1 : HOCKEY_RIVALS.indexOf(foe) + 1;
    const style = foe === 'duo' ? null : STYLES[foe];
    this.style = style && (easy ? { ...style, speed: style.speed * 0.72, power: style.power * 0.8, spread: style.spread * 1.7, react: style.react + 0.06 } : style);
    this.brain = this.style && new Hand(this.style, rng, 1);
    this.ghost = new Hand(STYLES.mia, rng, -1);
    this.serve(rng.next() < 0.5 ? 1 : -1);
  }

  get isNapping(): boolean {
    return this.brain?.isNapping ?? false;
  }

  takeNews(): HockeyNews[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  /** Legt einen Puck bereit. `side` 1 ist deine Hälfte. */
  private serve(side: 1 | -1, x = 0): void {
    this.pucks.push({ key: (this.keys += 1), x, z: side * 26, vx: 0, vz: 0, slip: null, flash: 0 });
    this.held = 0;
  }

  protected tick(pad: Pad): void {
    if (this.pause > 0 && (this.pause -= STEP_S) <= 0) this.cue('start');
    this.steer(pad);
    for (const one of [this.own, this.rival]) one.hit = Math.max(one.hit - STEP_S * 4, 0);
    for (const puck of this.pucks) puck.flash = Math.max(puck.flash - STEP_S * 5, 0);
    for (let i = 0; i < PARTS; i += 1) this.slide(STEP_S / PARTS);
    if (this.pause <= 0) this.watch();
  }

  private steer(pad: Pad): void {
    const { own, rival } = this;
    if (pad.demo) {
      const { vx, vz } = this.ghost.move(own, this.pucks);
      this.push(own, vx, vz, 2600);
    } else this.lead(own, pad, pad.a);
    if (this.brain) {
      // Wer zurückliegt und Rex heißt, wird erst richtig wach.
      const rage = this.foe === 'rex' && this.mine > this.theirs ? 1.14 : 1;
      const { vx, vz } = this.brain.move(rival, this.pucks, rage);
      this.push(rival, vx, vz, 3400);
    } else if (pad.second) this.lead(rival, pad.second, false);
    else this.push(rival, 0, 0, 3000);
  }

  private lead(hand: Mallet, { x, y, point }: Pick<Pad, 'x' | 'y' | 'point'>, boost: boolean): void {
    if (point) {
      const [dx, dz] = [point.x - hand.x, point.y - hand.z];
      const far = Math.hypot(dx, dz);
      const pace = Math.min(far * 32, HAND.point);
      hand.vx = far > 0.01 ? (dx / far) * pace : 0;
      hand.vz = far > 0.01 ? (dz / far) * pace : 0;
      return;
    }
    const pace = (boost ? HAND.boost : HAND.keys) / (x && y ? Math.SQRT2 : 1);
    this.push(hand, x * pace, y * pace, 2400);
  }

  /** Nähert das Tempo der Hand an, `grip` in cm/s². */
  private push(hand: Mallet, vx: number, vz: number, grip: number): void {
    const [dx, dz] = [vx - hand.vx, vz - hand.vz];
    const k = Math.min((grip * STEP_S) / Math.max(Math.hypot(dx, dz), 0.001), 1);
    hand.vx += dx * k;
    hand.vz += dz * k;
  }

  private slide(dt: number): void {
    for (const [hand, side] of [[this.own, 1], [this.rival, -1]] as const) {
      const [x, z] = [hand.x, hand.z];
      const room = TABLE.x - TABLE.mallet;
      hand.x = clamp(hand.x + hand.vx * dt, -room, room);
      const [near, far] = [side < 0 && !this.forTwo ? REACH_Z : TABLE.mallet, TABLE.z - TABLE.mallet];
      hand.z = side * clamp((hand.z + hand.vz * dt) * side, near, far);
      // Wer an der Bande lehnt, schlägt auch nicht mehr mit vollem Tempo.
      hand.vx = (hand.x - x) / dt;
      hand.vz = (hand.z - z) / dt;
    }
    for (const puck of [...this.pucks]) {
      if (this.pause <= 0) {
        const slow = Math.exp(-SLIDE * dt);
        puck.vx *= slow;
        puck.vz *= slow;
        puck.x += puck.vx * dt;
        puck.z += puck.vz * dt;
      }
      this.strike(puck, this.own, 'du');
      this.strike(puck, this.rival, 'gegner');
      this.walls(puck);
      if (Math.abs(puck.z) > TABLE.z + TABLE.puck) this.goal(puck);
    }
    const [a, b] = this.pucks;
    if (a && b) this.bump(a, b);
  }

  /** Hand trifft Puck. Die Hand ist schwer, sie bleibt in ihrer Bahn. */
  private strike(puck: Puck, hand: Mallet, by: Side): void {
    const reach = TABLE.puck + TABLE.mallet;
    let [dx, dz] = [puck.x - hand.x, puck.z - hand.z];
    let far = Math.hypot(dx, dz);
    if (far >= reach) return;
    if (far < 0.01) [dx, dz, far] = [0, by === 'du' ? -1 : 1, 1];
    const [nx, nz] = [dx / far, dz / far];
    puck.x = hand.x + nx * reach;
    puck.z = hand.z + nz * reach;
    const into = (puck.vx - hand.vx) * nx + (puck.vz - hand.vz) * nz;
    if (into >= 0 || this.pause > 0) return;
    const wasFast = Math.hypot(puck.vx, puck.vz);
    const cameIn = (by === 'du' ? puck.vz : -puck.vz) > 150;
    const wasComing = (by === 'du' ? puck.vz : -puck.vz) > 20;
    puck.vx -= 1.82 * into * nx;
    puck.vz -= 1.82 * into * nz;
    this.limit(puck);
    if (-into > 18) {
      puck.flash = 1;
      hand.hit = clamp(-into / 300, 0.2, 1);
      this.cue('punch');
    }
    if (cameIn && wasFast > 210 && Math.abs(hand.z) > TABLE.z - 40) this.news.push({ id: 'save', by });
    const home = by === 'du' ? 1 : -1;
    if (puck.vz * home <= 0) puck.slip = null;
    else if (!wasComing) puck.slip = by;
  }

  private bump(a: Puck, b: Puck): void {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const far = Math.hypot(dx, dz);
    if (far >= 2 * TABLE.puck || far < 0.001) return;
    const [nx, nz] = [dx / far, dz / far];
    const apart = (2 * TABLE.puck - far) / 2;
    a.x -= nx * apart;
    a.z -= nz * apart;
    b.x += nx * apart;
    b.z += nz * apart;
    const into = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (into >= 0) return;
    a.vx += into * nx * 0.95;
    a.vz += into * nz * 0.95;
    b.vx -= into * nx * 0.95;
    b.vz -= into * nz * 0.95;
    this.cue('block');
  }

  private bounce(puck: Puck, nx: number, nz: number, keep: number): boolean {
    const into = puck.vx * nx + puck.vz * nz;
    if (into >= 0) return false;
    puck.vx -= (1 + keep) * into * nx;
    puck.vz -= (1 + keep) * into * nz;
    if (-into > 22) this.cue('block');
    return -into > 60;
  }

  private walls(puck: Puck): void {
    const { x: X, z: Z, corner, goal, puck: r } = TABLE;
    const [sx, sz] = [Math.sign(puck.x) || 1, Math.sign(puck.z) || 1];
    const [ax, az] = [Math.abs(puck.x), Math.abs(puck.z)];
    // Im Torschacht führen die Seiten den Puck hinein.
    if (az > Z) {
      if (ax > goal - r) {
        puck.x = sx * (goal - r);
        this.bounce(puck, -sx, 0, 0.4);
      }
      return;
    }
    if (ax > X - corner && az > Z - corner) {
      const [dx, dz] = [ax - (X - corner), az - (Z - corner)];
      const far = Math.hypot(dx, dz);
      if (far <= corner - r) return;
      const [nx, nz] = [(dx / far) * sx, (dz / far) * sz];
      puck.x = sx * (X - corner) + nx * (corner - r);
      puck.z = sz * (Z - corner) + nz * (corner - r);
      this.bounce(puck, -nx, -nz, 0.9);
      return;
    }
    if (ax > X - r) {
      puck.x = sx * (X - r);
      this.bounce(puck, -sx, 0, 0.92);
    }
    if (az <= Z - r) return;
    if (ax >= goal) {
      puck.z = sz * (Z - r);
      this.bounce(puck, 0, -sz, 0.9);
      return;
    }
    // Die Pfosten sind die Kanten der Bande.
    const [dx, dz] = [goal - ax, Z - az];
    const far = Math.hypot(dx, dz);
    if (far >= r || far < 0.001) return;
    const [nx, nz] = [(-dx / far) * sx, (-dz / far) * sz];
    puck.x = sx * goal + nx * r;
    puck.z = sz * Z + nz * r;
    if (this.bounce(puck, nx, nz, 0.8)) this.news.push({ id: 'post' });
  }

  private limit(puck: Puck): void {
    const speed = Math.hypot(puck.vx, puck.vz);
    if (speed <= FASTEST) return;
    puck.vx *= FASTEST / speed;
    puck.vz *= FASTEST / speed;
  }

  private goal(puck: Puck): void {
    const by: Side = puck.z < 0 ? 'du' : 'gegner';
    this.pucks.splice(this.pucks.indexOf(puck), 1);
    if (by === 'du') this.mine += 1;
    else this.theirs += 1;
    this.count();
    this.news.push({ id: 'goal', by, isOwn: puck.slip !== null && puck.slip !== by, mine: this.mine, theirs: this.theirs });
    this.cue(by === 'du' ? 'bigBoom' : 'hurt');
    if (Math.max(this.mine, this.theirs) >= GOALS) {
      this.pucks.length = 0;
      this.news.push({ id: 'end', by });
      return this.end();
    }
    // Beim Doppelpuck läuft der andere einfach weiter.
    if (this.pucks.length > 0) return;
    this.pause = PAUSE_S;
    this.brain?.settle();
    this.ghost.settle();
    const loser = by === 'du' ? -1 : 1;
    if (!this.hadDouble && this.mine + this.theirs >= DOUBLE_AT) {
      this.hadDouble = true;
      this.serve(1, -12);
      this.serve(-1, 12);
      this.pause = 2.2;
      this.news.push({ id: 'double' });
      this.cue('level');
    } else this.serve(loser);
  }

  /** Tore zählen mehr, je stärker der Gegner ist. Ein Sieg lohnt sich doppelt. */
  private count(): void {
    if (this.foe === 'duo') return;
    const isWon = this.mine >= GOALS;
    this.score = this.level * (this.mine * 100 + (isWon ? 1000 + (GOALS - this.theirs) * 50 : 0));
  }

  /** Niemand darf den Puck ewig behalten, und ein fast stehender Puck an der Mittellinie rollt weiter. */
  private watch(): void {
    if (this.pucks.length !== 1) return void (this.held = 0);
    const [puck] = this.pucks;
    const by: Side = puck.z >= 0 ? 'du' : 'gegner';
    if (by !== this.heldBy) [this.heldBy, this.held] = [by, 0];
    const was = this.held;
    this.held += STEP_S;
    if (was < HOLD_S - 3 && this.held >= HOLD_S - 3) this.cue('warn');
    if (this.held < HOLD_S) return;
    this.pucks.length = 0;
    this.news.push({ id: 'hold', by });
    this.serve(by === 'du' ? -1 : 1);
    this.pause = PAUSE_S;
  }
}
