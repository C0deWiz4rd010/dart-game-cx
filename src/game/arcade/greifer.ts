import type { Rng } from '../rules/rng';
import { Game, STEP_S, type Pad } from './core';
import { PLUSH, PLUSH_POINTS, type Plush, type PlushId, type Shelf } from './plush';

/**
 * Greifautomat „Greif zu!“. Alles in Zentimetern: x nach rechts, y nach oben, z zum Spieler.
 * Der Greifer ist ehrlich: Ob er hält, hängt nur davon ab, wie mittig er zupackt und wie stark er pendelt.
 */
export const BOX = { x: 30, z: 24, top: 60 } as const;
/** Gewinnschacht vorn links. Seine Glaswände halten den Haufen draußen. */
export const CHUTE = { x: -14, z: 7, wall: 13, atX: -22, atZ: 15.5 } as const;
/** Greifer: Höhe der Nabe in Ruhe, Länge der Zinken, offener und geschlossener Abstand ihrer Spitzen. */
export const CLAW = { home: 52, length: 10.5, open: 8.6, shut: 2.6, startX: -22, startZ: 15.5 } as const;

export const TRIES = 3;
export const TIME = 25;
const COUNT = 22;
const SPEED = 24;
const DROP = 34;
const LIFT = 26;
/** So oft daneben, dann stellt Lotte den Greifer nach. */
export const HELP_AFTER = 3;

export type Phase = 'fahren' | 'senken' | 'greifen' | 'heben' | 'bringen' | 'öffnen' | 'zeigen';

export interface Toy extends Plush {
  key: number;
  x: number;
  y: number;
  z: number;
  /** Lage im vorigen Schritt, daraus ergibt sich die Geschwindigkeit. */
  ox: number;
  oy: number;
  oz: number;
  /** Zufällige Drehung im Haufen. */
  yaw: number;
  tilt: number;
}

export type GreiferNews = { id: 'grip'; toy: PlushId; good: boolean } | { id: 'slip' } | { id: 'miss' } | { id: 'won'; toy: PlushId; isNew: boolean; points: number } | { id: 'help' };

export class Greifer extends Game {
  toys: Toy[] = [];
  phase: Phase = 'fahren';
  /** Laufkatze oben. */
  x: number = CLAW.startX;
  z: number = CLAW.startZ;
  /** Höhe der Nabe. */
  y: number = CLAW.home;
  /** Auslenkung des Seils in Zentimetern. */
  swingX = 0;
  swingZ = 0;
  /** 0 offen, 1 zu. */
  shut = 0;
  held: Toy | null = null;
  clock = TIME / STEP_S;
  /** Gerade gewonnen, wird groß gezeigt. */
  prize: Toy | null = null;
  readonly won: PlushId[] = [];
  /** Fehlgriffe hintereinander, auch aus früheren Spielen. */
  misses: number;
  private vx = 0;
  private vz = 0;
  private wx = 0;
  private wz = 0;
  private wait = 0;
  private grip = 0;
  private offX = 0;
  private offZ = 0;
  private offY = 0;
  private scored = false;
  private news: GreiferNews[] = [];
  private helped = false;
  private isFilling = false;
  /** So viele Schritte hat sich im Haufen nichts mehr bewegt. */
  private still = 0;

  constructor(private readonly rng: Rng, private readonly easy: boolean, private readonly shelf: Shelf = {}, misses = 0) {
    super();
    this.lives = TRIES;
    this.misses = misses;
    this.fill();
  }

  get isHelped(): boolean {
    return this.easy || this.misses >= HELP_AFTER;
  }
  get secondsLeft(): number {
    return Math.ceil(this.clock * STEP_S);
  }
  /** Nabe des Greifers samt Pendeln. */
  get hub(): { x: number; y: number; z: number } {
    const low = (CLAW.home - this.y) / CLAW.home;
    return { x: this.x + this.swingX * (0.4 + low), y: this.y, z: this.z + this.swingZ * (0.4 + low) };
  }
  /** Höchste Stelle unter dem Greifer: Dorthin fällt sein Schatten. */
  get below(): number {
    const { x, z } = this.hub;
    return this.toys.reduce((high, toy) => {
      const far = Math.hypot(toy.x - x, toy.z - z);
      return toy === this.held || far >= toy.r ? high : Math.max(high, toy.y + Math.sqrt(toy.r ** 2 - far ** 2));
    }, 0);
  }

  takeNews(): GreiferNews[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  // --- Der Haufen ---

  private fill(): void {
    const { rng } = this;
    // Von jeder Sorte etwas, Seltenes nur vereinzelt. Etwas, das noch fehlt, ist immer dabei.
    const missing = PLUSH.filter(({ id }) => !this.shelf[id]);
    const pick = (from: readonly Plush[]): Plush => from[Math.floor(rng.next() * from.length)];
    const list: Plush[] = [];
    if (missing.length > 0) list.push(pick(missing), pick(missing));
    while (list.length < COUNT) {
      const roll = rng.next();
      list.push(pick(PLUSH.filter(({ tier }) => tier === (roll < 0.06 ? 2 : roll < 0.38 ? 1 : 0))));
    }
    // Mischen, damit das Gesuchte nicht immer unten liegt
    for (let i = list.length - 1; i > 0; i -= 1) {
      const k = Math.floor(rng.next() * (i + 1));
      [list[i], list[k]] = [list[k], list[i]];
    }
    this.toys = list.map((plush, key) => {
      let [x, z] = [0, 0];
      do [x, z] = [(rng.next() * 2 - 1) * (BOX.x - 8), (rng.next() * 2 - 1) * (BOX.z - 8)];
      while (x < CHUTE.x + 8 && z > CHUTE.z - 8);
      const y = 8 + key * 3.4;
      return { ...plush, key, x, y, z, ox: x, oy: y, oz: z, yaw: (rng.next() - 0.5) * 2.4, tilt: (rng.next() - 0.5) * 0.7 };
    });
    // Beim Einräumen ist der Schacht noch zugedeckt.
    this.isFilling = true;
    for (let i = 0; i < 420 && this.still < 20; i += 1) this.settle();
    this.isFilling = false;
  }

  /** Ein Schritt für alles, was frei liegt: fallen, auseinanderschieben, abbremsen. */
  private settle(): void {
    // Liegt alles still und rührt niemand daran, gibt es nichts zu rechnen.
    if (this.still > 20 && !['senken', 'greifen', 'öffnen'].includes(this.phase)) return;
    const { toys, held } = this;
    const free = toys.filter((toy) => toy !== held);
    for (const toy of free) {
      const [vx, vy, vz] = [toy.x - toy.ox, toy.y - toy.oy, toy.z - toy.oz];
      [toy.ox, toy.oy, toy.oz] = [toy.x, toy.y, toy.z];
      // Plüsch rollt nicht weit und springt nicht.
      toy.x += Math.abs(vx) < 0.02 ? 0 : vx * 0.86;
      toy.y += Math.max(vy * 0.985, -2.4) - 0.11;
      toy.z += Math.abs(vz) < 0.02 ? 0 : vz * 0.86;
    }
    for (let round = 0; round < 4; round += 1) {
      for (let i = 0; i < free.length; i += 1) for (let k = i + 1; k < free.length; k += 1) {
        const [a, b] = [free[i], free[k]];
        const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
        // Weich: Ein bisschen dürfen sie sich eindrücken.
        const room = (a.r + b.r) * 0.93;
        const square = dx * dx + dy * dy + dz * dz;
        if (square >= room * room) continue;
        const far = Math.sqrt(square) || 0.01;
        const push = (room - far) / 2;
        const [px, py, pz] = [(dx / far) * push, (dy / far) * push, (dz / far) * push];
        a.x -= px;
        a.y -= py;
        a.z -= pz;
        b.x += px;
        b.y += py;
        b.z += pz;
      }
      for (const toy of free) this.contain(toy);
    }
    this.still = free.every((toy) => Math.abs(toy.x - toy.ox) + Math.abs(toy.y - toy.oy) + Math.abs(toy.z - toy.oz) < 0.03) ? this.still + 1 : 0;
    for (const toy of free) if (toy.y < toy.r + 0.05 && !this.inChute(toy)) {
      toy.ox += (toy.x - toy.ox) * 0.35;
      toy.oz += (toy.z - toy.oz) * 0.35;
    }
  }

  private inChute({ x, z }: Pick<Toy, 'x' | 'z'>): boolean {
    return x < CHUTE.x && z > CHUTE.z;
  }

  private contain(toy: Toy): void {
    const { r } = toy;
    // Im Schacht geht es ungebremst nach unten.
    if (!this.isFilling && this.inChute(toy) && toy.y < CHUTE.wall + r) {
      toy.x += (CHUTE.atX - toy.x) * 0.3;
      toy.z += (CHUTE.atZ - toy.z) * 0.3;
      return;
    }
    toy.x = Math.min(Math.max(toy.x, -BOX.x + r), BOX.x - r);
    toy.z = Math.min(Math.max(toy.z, -BOX.z + r), BOX.z - r);
    toy.y = Math.max(toy.y, r);
    if (toy.y > CHUTE.wall && !this.isFilling) return;
    if (this.isFilling && this.inChute(toy)) {
      // Auf dem kürzeren Weg wieder hinaus
      if (CHUTE.x - toy.x < toy.z - CHUTE.z) toy.x = CHUTE.x + r;
      else toy.z = CHUTE.z - r;
      return;
    }
    // Nächster Punkt des Schachts, von dort wird weggeschoben
    const [nx, nz] = [Math.min(toy.x, CHUTE.x), Math.max(toy.z, CHUTE.z)];
    const [dx, dz] = [toy.x - nx, toy.z - nz];
    const far = Math.hypot(dx, dz);
    if (far >= r || far === 0) return;
    toy.x = nx + (dx / far) * r;
    toy.z = nz + (dz / far) * r;
  }

  // --- Greifer ---

  protected tick(pad: Pad): void {
    if (this.time === 1) this.cue('start');
    if (this.isHelped && !this.easy && !this.helped) {
      this.helped = true;
      this.news.push({ id: 'help' });
    }
    const toTop = this.phase === 'bringen';
    const goal = this.phase === 'fahren' ? { x: pad.x * SPEED, z: pad.y * SPEED } : toTop ? { x: this.aim(CLAW.startX - this.x), z: this.aim(CLAW.startZ - this.z) } : { x: 0, z: 0 };
    this.travel(goal);
    this[({ fahren: 'drive', senken: 'lower', greifen: 'close', heben: 'raise', bringen: 'carry', öffnen: 'open', zeigen: 'present' } as const)[this.phase]](pad);
    this.settle();
    if (this.held) {
      const { hub, held } = this;
      [held.ox, held.oy, held.oz] = [held.x, held.y, held.z];
      this.offX *= 0.96;
      this.offZ *= 0.96;
      [held.x, held.y, held.z] = [hub.x + this.offX, hub.y - this.offY, hub.z + this.offZ];
    }
    this.collect();
  }

  private aim(way: number): number {
    return Math.max(Math.min(way * 5, SPEED), -SPEED);
  }

  /** Die Laufkatze fährt weich an, der Greifer pendelt hinterher. */
  private travel(goal: { x: number; z: number }): void {
    const [bx, bz] = [this.vx, this.vz];
    const slow = 0.11;
    this.vx += (goal.x - this.vx) * slow;
    this.vz += (goal.z - this.vz) * slow;
    const [limX, limZ] = [BOX.x - 7, BOX.z - 7];
    this.x += this.vx * STEP_S;
    this.z += this.vz * STEP_S;
    if (Math.abs(this.x) > limX) [this.x, this.vx] = [Math.sign(this.x) * limX, 0];
    if (Math.abs(this.z) > limZ) [this.z, this.vz] = [Math.sign(this.z) * limZ, 0];
    // Je tiefer der Greifer hängt, desto träger schwingt er.
    const pull = 30 - 12 * ((CLAW.home - this.y) / CLAW.home);
    this.wx += (-this.swingX * pull - this.wx * 1.5) * STEP_S - (this.vx - bx) * 0.32;
    this.wz += (-this.swingZ * pull - this.wz * 1.5) * STEP_S - (this.vz - bz) * 0.32;
    this.swingX += this.wx * STEP_S;
    this.swingZ += this.wz * STEP_S;
  }

  drive(): void {
    this.shut = Math.max(this.shut - 0.05, 0);
    this.clock -= 1;
    if (this.clock > 0 && this.clock <= 300 && this.clock % 60 === 0) this.cue('warn');
    if (!this.tap.a && this.clock > 0) return;
    this.phase = 'senken';
    this.scored = false;
    this.cue('drop');
  }

  lower(): void {
    this.y -= DROP * STEP_S;
    const { hub } = this;
    // Die offenen Zinken schieben den Haufen auseinander.
    for (let i = 0; i < 3; i += 1) {
      const turn = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const tip = { x: hub.x + Math.cos(turn) * CLAW.open, y: hub.y - CLAW.length, z: hub.z + Math.sin(turn) * CLAW.open };
      for (const toy of this.toys) {
        const [dx, dy, dz] = [toy.x - tip.x, toy.y - tip.y, toy.z - tip.z];
        const far = Math.hypot(dx, dy, dz) || 0.01;
        const push = toy.r * 0.85 - far;
        if (push <= 0) continue;
        const flat = Math.hypot(dx, dz) || 0.01;
        toy.x += (dx / flat) * push * 0.5;
        toy.z += (dz / flat) * push * 0.5;
        toy.y += Math.min(dy / far, 0) * push * 0.2;
      }
    }
    const under = this.toys.some((toy) => Math.hypot(toy.x - hub.x, toy.z - hub.z) < toy.r * 0.75 && hub.y - (toy.y + toy.r) < 0.6);
    if (!under && this.y > CLAW.length + 0.6) return;
    this.phase = 'greifen';
    this.wait = 34;
    this.cue('block');
  }

  close(): void {
    this.wait -= 1;
    this.shut = Math.min(1 - this.wait / 34, 1);
    if (this.wait > 0) return;
    const { hub } = this;
    // Gegriffen wird, was der Mitte am nächsten liegt und nicht zu tief steckt.
    const reach = (toy: Toy): number => Math.hypot(toy.x - hub.x, toy.z - hub.z) / (toy.r * (this.isHelped ? 0.95 : 0.62));
    const near = this.toys.filter((toy) => reach(toy) < 1 && toy.y > hub.y - CLAW.length - 1.5 && toy.y < hub.y).sort((a, b) => reach(a) - reach(b))[0];
    this.phase = 'heben';
    if (!near) return;
    this.held = near;
    this.grip = this.isHelped ? 1 : 1 - reach(near);
    [this.offX, this.offY, this.offZ] = [near.x - hub.x, hub.y - near.y, near.z - hub.z];
    this.news.push({ id: 'grip', toy: near.id, good: this.grip > 0.46 });
    this.cue('punch');
  }

  raise(): void {
    this.y = Math.min(this.y + LIFT * STEP_S, CLAW.home);
    // Kurz nach dem Anheben zieht das ganze Gewicht.
    if (this.held && this.y > 30 && this.grip < 0.18) this.slip();
    if (this.y < CLAW.home) return;
    if (this.held && this.grip < 0.28) this.slip();
    this.phase = 'bringen';
  }

  carry(): void {
    // Schaukelt es zu sehr, rutscht ein schlecht gefasstes Tier heraus.
    if (this.held && this.grip < 0.46 && Math.hypot(this.swingX, this.swingZ) > 0.6 + this.grip * 5) this.slip();
    if (Math.hypot(CLAW.startX - this.x, CLAW.startZ - this.z) > 0.5 || Math.hypot(this.vx, this.vz) > 4) return;
    this.phase = 'öffnen';
    this.wait = this.held ? 70 : 14;
  }

  open(): void {
    this.shut = Math.max(this.shut - 0.06, 0);
    if (this.shut < 0.6) this.held = null;
    if ((this.wait -= 1) > 0) return;
    if (!this.scored) {
      this.misses += 1;
      this.news.push({ id: 'miss' });
      this.cue('hurt');
    }
    if (this.prize) {
      this.phase = 'zeigen';
      this.wait = 150;
    } else this.next();
  }

  present(pad: Pad): void {
    this.wait -= 1;
    // Wer schon weiß, was er hat, tippt weiter.
    if (this.wait > 0 && !(this.wait < 110 && (this.tap.a || pad.b))) return;
    this.prize = null;
    this.next();
  }

  private next(): void {
    this.lives = (this.lives ?? 1) - 1;
    if (this.lives <= 0) {
      this.over = true;
      this.cue('over');
      return;
    }
    this.phase = 'fahren';
    this.clock = TIME / STEP_S;
    this.helped = false;
  }

  private slip(): void {
    const { held } = this;
    if (!held) return;
    this.held = null;
    this.still = 0;
    [held.ox, held.oy, held.oz] = [held.x - this.vx * STEP_S * 0.6, held.y, held.z - this.vz * STEP_S * 0.6];
    this.news.push({ id: 'slip' });
    this.cue('turn');
  }

  /** Was unten im Schacht ankommt, gehört dir, auch ein Glücksrutscher. */
  private collect(): void {
    const fallen = this.toys.find((toy) => toy !== this.held && this.inChute(toy) && toy.y < 0);
    if (!fallen) return;
    this.toys.splice(this.toys.indexOf(fallen), 1);
    const isNew = !this.shelf[fallen.id] && !this.won.includes(fallen.id);
    const points = PLUSH_POINTS[fallen.tier] + (isNew ? 500 : 0);
    this.score += points;
    this.won.push(fallen.id);
    this.prize = fallen;
    this.scored = true;
    this.misses = 0;
    this.news.push({ id: 'won', toy: fallen.id, isNew, points });
    this.cue(isNew || fallen.tier === 2 ? 'bigBoom' : 'bonus');
  }
}
