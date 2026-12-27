import type { Rng } from '../rules/rng';
import { clamp, Game, STEP_S, type Pad } from './core';
import { BALL_R, BUMPERS, FLIPPER, GATES, HOLE, LANE, LANES, RAILS, RAMP, RAMP_MOUTH, RAMP_WAY, SLING_R, SLINGS, SPINNER, TARGETS, type LampId, type Pt } from './flipperTable';

/** Hangabtrieb auf dem schrägen Tisch, cm/s². */
const PULL = 130;
/** Bremst die Kugel, wenn sie die Rampe hinaufsteigt. */
const LIFT = 480;
const SUBSTEPS = 8;
const DT = STEP_S / SUBSTEPS;
/** Schneller wird keine Kugel, sonst springt sie durch Wände. */
const TOP_SPEED = 330;
const BALLS = 3;
const EASY_BALLS = 5;
/** So lange nach dem Abschuss kommt eine verlorene Kugel zurück, in Schritten. */
const SAVE = 60 * 12;
const EASY_SAVE = 60 * 25;
/** Ab hier gilt das Anstupsen als Mogeln. */
const TILT_AT = 3;
/** Rührt sich eine Kugel so lange nicht, sucht der Automat sie. */
const LOST_STEPS = 60 * 5;

export type Need = 'bumper' | 'orbit' | 'ramp' | 'target' | 'jackpot';
/** Fünf Kapitel einer Reise zum Kometen. Das letzte ist das Mehrkugelspiel. */
export const CHAPTERS: readonly { id: 'sonde' | 'mond' | 'schweif' | 'funk' | 'fang'; need: Need; count: number; seconds: number; points: number }[] = [
  { id: 'sonde', need: 'bumper', count: 12, seconds: 50, points: 150_000 },
  { id: 'mond', need: 'orbit', count: 2, seconds: 60, points: 250_000 },
  { id: 'schweif', need: 'ramp', count: 2, seconds: 60, points: 350_000 },
  { id: 'funk', need: 'target', count: 7, seconds: 60, points: 450_000 },
  { id: 'fang', need: 'jackpot', count: 3, seconds: 90, points: 1_000_000 }
];
export type ChapterId = (typeof CHAPTERS)[number]['id'];

export type FlipperNews =
  | { id: 'bumper' | 'target' | 'komet' | 'orbit' | 'ramp' | 'hole' | 'gates' | 'jackpot' | 'spinner' | 'skill' | 'super'; points: number }
  | { id: 'chapter' | 'done' | 'failed'; chapter: number; points?: number }
  | { id: 'saved' | 'extra' | 'drain' | 'tilt' | 'warn' | 'ready' | 'multi' | 'search' }
  | { id: 'bonus'; points: number; times: number };

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Höhe über dem Spielfeld, nur auf der Rampe und im Loch. */
  h: number;
  on: 'feld' | 'bahn' | 'rampe' | 'loch';
  /** Auf der Rampe der Weg und die Fahrt darauf, im Loch die restliche Zeit. */
  s: number;
  sv: number;
  still: number;
  /** Kommt von links die Umlaufbahn herauf. */
  orbit: number;
}

interface Segment {
  ax: number;
  ay: number;
  dx: number;
  dy: number;
  len2: number;
  r: number;
  bounce: number;
  oneWay: boolean;
}
const segments: readonly Segment[] = RAILS.flatMap(({ points, r, bounce, closed, oneWay }) =>
  points.slice(0, closed ? undefined : -1).map(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    return { ax, ay, dx: bx - ax, dy: by - ay, len2: (bx - ax) ** 2 + (by - ay) ** 2, r, bounce, oneWay: oneWay === true };
  })
);
const slingSides = SLINGS.map((corners) => corners.map(([ax, ay], i) => {
  const [bx, by] = corners[(i + 1) % 3];
  return { ax, ay, dx: bx - ax, dy: by - ay, len2: (bx - ax) ** 2 + (by - ay) ** 2, r: SLING_R, bounce: 0.5, oneWay: false };
}));

/** Ein Flipperfinger. `side` ist -1 links und 1 rechts. */
export class Finger {
  angle: number = FLIPPER.rest;
  /** Drehung je Sekunde, aufwärts positiv. */
  spin = 0;

  constructor(readonly side: -1 | 1) {}

  move(up: boolean): void {
    const goal = up ? FLIPPER.up : FLIPPER.rest;
    const step = (up ? FLIPPER.upSpeed : FLIPPER.downSpeed) * DT;
    const next = up ? Math.min(this.angle + step, goal) : Math.max(this.angle - step, goal);
    this.spin = (next - this.angle) / DT;
    this.angle = next;
  }

  get tip(): Pt {
    return [this.side * (FLIPPER.x - Math.cos(this.angle) * FLIPPER.length), FLIPPER.y + Math.sin(this.angle) * FLIPPER.length];
  }
}

const near = (ball: Ball, [x, y]: Pt, r: number): boolean => (ball.x - x) ** 2 + (ball.y - y) ** 2 < r * r;

export class Flipper extends Game {
  readonly balls: Ball[] = [];
  readonly fingers = [new Finger(-1), new Finger(1)] as const;
  /** Wie weit der Abzug gezogen ist, 0 bis 1. */
  pull = 0;
  readonly letters = TARGETS.map(() => false);
  readonly gates = GATES.map(() => false);
  /** Zeit seit dem letzten Schlag, für Licht und Bewegung. */
  readonly bumped = BUMPERS.map(() => 99);
  readonly slung = SLINGS.map(() => 99);
  readonly knocked = TARGETS.map(() => 99);
  spinner = 0;
  spinnerSpeed = 0;
  /** Laufendes Kapitel oder -1. */
  chapter = -1;
  /** Nächstes Kapitel. */
  next = 0;
  left = 0;
  /** Verbleibende Schritte im Kapitel. */
  clock = 0;
  readonly finished = CHAPTERS.map(() => false);
  /** KOMET steht, die Mondbasis startet das nächste Kapitel. */
  isReady = false;
  times = 1;
  save = 0;
  extras = 0;
  isTilted = false;
  /** Welche Kugel gerade dran ist, ab 1. */
  turn = 1;
  /** Punkte je Kugel, die am Ende vervielfacht werden. */
  private feats = 0;
  private docks = 0;
  private tilt = 0;
  private wait = 0;
  private skill: number;
  private launched = false;
  private combo = 0;
  private gaveExtra = false;
  private toLaunch = 0;
  private news: FlipperNews[] = [];

  constructor(private readonly rng: Rng, private readonly easy = false) {
    super();
    this.lives = easy ? EASY_BALLS : BALLS;
    this.skill = Math.floor(rng.next() * 3);
    this.serve();
  }

  /** Gerade angestupst: Richtung, sonst 0. Liest man es, ist es weg. */
  get pushed(): number {
    const { push } = this;
    this.push = 0;
    return push;
  }
  private push = 0;

  takeNews(): FlipperNews[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  get skillGate(): number | null {
    return this.launched ? null : this.skill;
  }

  get secondsLeft(): number {
    return Math.ceil(this.clock / 60);
  }

  get isMulti(): boolean {
    return this.balls.length > 1;
  }

  /** Was gerade leuchtet: 1 an, 0 aus, dazwischen blinkt es. */
  lamp(id: LampId): number {
    const blink = this.time % 24 < 12 ? 1 : 0.12;
    const slow = this.time % 60 < 32 ? 1 : 0.25;
    if (this.isTilted) return 0;
    const letter = 'komet'.indexOf(id);
    if (id.length === 1 && letter >= 0) return this.letters[letter] ? 1 : this.need === 'target' ? blink : 0.06;
    if (id.startsWith('tor')) {
      const at = Number(id.slice(3));
      return this.skillGate === at ? blink : this.gates[at] ? 1 : 0.06;
    }
    if (id.startsWith('kapitel')) {
      const at = Number(id.slice(7)) - 1;
      return at === this.chapter ? blink : this.finished[at] ? 1 : at === this.next && this.isReady ? slow : 0.06;
    }
    if (id === 'orbit') return this.need === 'orbit' ? blink : 0.12;
    if (id === 'rampe') return this.need === 'ramp' ? blink : 0.12;
    if (id === 'jackpot') return this.need === 'jackpot' ? blink : 0.04;
    if (id === 'basis') return this.isReady && this.chapter < 0 ? blink : 0.12;
    if (id === 'retter') return this.save > 180 ? slow : this.save > 0 ? blink : 0.04;
    return this.extras > 0 ? 1 : 0.04;
  }

  get need(): Need | null {
    return this.chapter < 0 ? null : CHAPTERS[this.chapter].need;
  }

  protected tick(pad: Pad): void {
    for (const list of [this.bumped, this.slung, this.knocked]) for (let i = 0; i < list.length; i += 1) list[i] += 1;
    if (this.wait > 0 && (this.wait -= 1) === 0) this.serve();
    const waiting = this.balls.find(({ on }) => on === 'bahn');
    this.plunge(pad, waiting ?? null);
    const [left, right] = [pad.a && !this.isTilted, pad.b && !this.isTilted];
    if ((this.tap.a || this.tap.b) && !this.isTilted) {
      this.cue('turn');
      this.shift(this.tap.a ? -1 : 1);
    }
    if (this.tap.y === -1) this.nudge(pad.x);
    this.tilt = Math.max(this.tilt - 0.3 * STEP_S, 0);
    for (let i = 0; i < SUBSTEPS; i += 1) {
      this.fingers[0].move(left);
      this.fingers[1].move(right);
      for (const ball of this.balls) this.travel(ball);
      this.meet();
    }
    this.spinner += this.spinnerSpeed * STEP_S;
    this.spinnerSpeed *= 0.975;
    if (Math.abs(this.spinnerSpeed) < 2) this.spinnerSpeed = 0;
    if (Math.floor(this.spinner / Math.PI) !== Math.floor((this.spinner - this.spinnerSpeed * STEP_S) / Math.PI)) this.gain(300);
    for (const ball of [...this.balls]) this.watch(ball);
    if (this.combo > 0) this.combo -= 1;
    if (this.save > 0 && this.launched) this.save -= 1;
    if (this.toLaunch > 0 && !this.balls.some(({ on }) => on === 'bahn') && this.time % 50 === 0) this.feed();
    this.run();
  }

  private gain(points: number): void {
    if (!this.isTilted) this.score += points;
  }

  private tell(news: FlipperNews): void {
    this.news.push(news);
  }

  // --- Abschuss ---

  private serve(): void {
    this.launched = false;
    this.isTilted = false;
    this.tilt = 0;
    this.save = this.easy ? EASY_SAVE : SAVE;
    this.skill = Math.floor(this.rng.next() * 3);
    this.feed();
    this.tell({ id: 'ready' });
  }

  private feed(): void {
    if (this.toLaunch > 0) this.toLaunch -= 1;
    this.balls.push({ x: LANE.x, y: LANE.rest, vx: 0, vy: 0, h: 0, on: 'bahn', s: 0, sv: 0, still: 0, orbit: 0 });
  }

  private plunge(pad: Pad, ball: Ball | null): void {
    // Im Mehrkugelspiel und nach einer Rettung schießt der Automat selbst.
    const auto = ball !== null && this.launched;
    if (ball && (auto ? ball.still++ > 30 : pad.y === 1 || pad.b)) {
      if (!auto) {
        this.pull = Math.min(this.pull + STEP_S * 0.9, 1);
        return;
      }
      this.fire(ball, 0.72 + this.rng.next() * 0.25);
    } else if (ball && !auto && this.pull > 0.02) this.fire(ball, this.pull);
    else this.pull = Math.max(this.pull - STEP_S * 12, 0);
  }

  private fire(ball: Ball, power: number): void {
    Object.assign(ball, { on: 'feld', vy: 112 + 128 * power, vx: 0, still: 0 });
    this.pull = 0;
    this.cue('shot');
  }

  // --- Bewegung ---

  private travel(ball: Ball): void {
    if (ball.on === 'bahn' || ball.on === 'loch') return;
    if (ball.on === 'rampe') return this.climb(ball);
    ball.vy -= PULL * DT;
    const speed = Math.hypot(ball.vx, ball.vy);
    const keep = (speed > TOP_SPEED ? TOP_SPEED / speed : 1) * (1 - 0.06 * DT);
    ball.vx *= keep;
    ball.vy *= keep;
    ball.x += ball.vx * DT;
    ball.y += ball.vy * DT;
    for (const wall of segments) this.touch(ball, wall);
    slingSides.forEach((sides, i) => sides.forEach((side, k) => {
      const hit = this.touch(ball, side);
      // Nur die lange Seite schlägt aus, und nur nach einem echten Stoß.
      if (k !== 0 || !hit || hit.speed < 16 || this.slung[i] < 8 || this.isTilted) return;
      ball.vx += hit.nx * 105;
      ball.vy += hit.ny * 105 + (this.rng.next() - 0.5) * 14;
      this.slung[i] = 0;
      this.gain(110);
      this.cue('punch');
    }));
    BUMPERS.forEach(({ x, y, r }, i) => {
      const [dx, dy] = [ball.x - x, ball.y - y];
      const far = Math.hypot(dx, dy);
      const gap = far - r - BALL_R;
      if (gap >= 0 || far === 0) return;
      const [nx, ny] = [dx / far, dy / far];
      ball.x -= nx * gap;
      ball.y -= ny * gap;
      const into = ball.vx * nx + ball.vy * ny;
      if (into >= 0) return;
      const kick = this.isTilted ? -into * 0.5 : Math.max(-into * 0.6, 115);
      ball.vx += (kick - into) * nx;
      ball.vy += (kick - into) * ny;
      if (this.isTilted) return;
      this.bumped[i] = 0;
      const points = this.need === 'bumper' ? 3000 : 1000;
      this.gain(points);
      this.tell({ id: 'bumper', points });
      this.cue('boom');
      this.progress('bumper');
    });
    for (const finger of this.fingers) this.strike(ball, finger);
  }

  /** Abprall an einer runden Kante. Gibt zurück, wie fest es war. */
  private touch(ball: Ball, wall: Segment): { nx: number; ny: number; speed: number } | null {
    const [px, py] = [ball.x - wall.ax, ball.y - wall.ay];
    const t = clamp((px * wall.dx + py * wall.dy) / wall.len2, 0, 1);
    const [dx, dy] = [px - wall.dx * t, py - wall.dy * t];
    const reach = wall.r + BALL_R;
    const far2 = dx * dx + dy * dy;
    if (far2 >= reach * reach || far2 === 0) return null;
    // Die Klappe geht nur nach oben auf.
    if (wall.oneWay && (ball.vy > 0 || dy < 0)) return null;
    const far = Math.sqrt(far2);
    const [nx, ny] = [dx / far, dy / far];
    ball.x += nx * (reach - far);
    ball.y += ny * (reach - far);
    const into = ball.vx * nx + ball.vy * ny;
    if (into >= 0) return { nx, ny, speed: 0 };
    // Langsam rollt die Kugel an der Wand entlang, statt zu zittern.
    const bounce = -into < 9 ? 0 : wall.bounce;
    ball.vx -= (1 + bounce) * into * nx;
    ball.vy -= (1 + bounce) * into * ny;
    return { nx, ny, speed: -into };
  }

  private strike(ball: Ball, finger: Finger): void {
    const [ax, ay] = [finger.side * FLIPPER.x, FLIPPER.y];
    const [tx, ty] = finger.tip;
    const [dx, dy] = [tx - ax, ty - ay];
    const t = clamp(((ball.x - ax) * dx + (ball.y - ay) * dy) / (FLIPPER.length ** 2), 0, 1);
    const [ox, oy] = [ball.x - ax - dx * t, ball.y - ay - dy * t];
    const reach = FLIPPER.base + (FLIPPER.tip - FLIPPER.base) * t + BALL_R;
    const far = Math.hypot(ox, oy);
    if (far >= reach || far === 0) return;
    const [nx, ny] = [ox / far, oy / far];
    ball.x += nx * (reach - far);
    ball.y += ny * (reach - far);
    // Der linke Finger dreht gegen den Uhrzeigersinn hoch, der rechte mit ihm.
    const turn = -finger.side * finger.spin;
    const [cx, cy] = [-turn * dy * t, turn * dx * t];
    const into = (ball.vx - cx) * nx + (ball.vy - cy) * ny;
    if (into >= 0) return;
    const bounce = finger.spin > 0 ? 0.42 : -into < 30 ? 0 : 0.28;
    ball.vx -= (1 + bounce) * into * nx;
    ball.vy -= (1 + bounce) * into * ny;
  }

  private climb(ball: Ball): void {
    let i = 0;
    while (i < RAMP_WAY.length - 2 && RAMP_WAY[i + 1] < ball.s) i += 1;
    const [a, b, long] = [RAMP[i], RAMP[i + 1], RAMP_WAY[i + 1] - RAMP_WAY[i]];
    ball.sv -= ((PULL * (b.y - a.y) + LIFT * (b.h - a.h)) / long + ball.sv * 0.05) * DT;
    ball.s += ball.sv * DT;
    const t = clamp((ball.s - RAMP_WAY[i]) / long, 0, 1);
    ball.x = a.x + (b.x - a.x) * t;
    ball.y = a.y + (b.y - a.y) * t;
    ball.h = a.h + (b.h - a.h) * t;
    if (ball.s <= 0) Object.assign(ball, { on: 'feld', h: 0, y: RAMP_MOUTH.y - 0.4, vx: 0, vy: Math.min(ball.sv, -20) });
    else if (ball.s >= RAMP_WAY[RAMP_WAY.length - 1]) {
      Object.assign(ball, { on: 'feld', h: 0, vx: 0, vy: -Math.min(ball.sv, 55) });
      this.climbed();
    }
  }

  /** Kugeln stoßen einander. */
  private meet(): void {
    const { balls } = this;
    for (let i = 0; i < balls.length; i += 1) for (let j = i + 1; j < balls.length; j += 1) {
      const [a, b] = [balls[i], balls[j]];
      if (a.on !== 'feld' || b.on !== 'feld') continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const far = Math.hypot(dx, dy);
      if (far >= 2 * BALL_R || far === 0) continue;
      const [nx, ny, push] = [dx / far, dy / far, BALL_R - far / 2];
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
      const into = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (into >= 0) continue;
      a.vx += into * 0.95 * nx;
      a.vy += into * 0.95 * ny;
      b.vx -= into * 0.95 * nx;
      b.vy -= into * 0.95 * ny;
    }
  }

  // --- Was die Kugel auslöst ---

  private readonly inside = new WeakMap<Ball, Set<string>>();

  /** Nur beim Hineinrollen wahr. */
  private enters(ball: Ball, id: string, isIn: boolean): boolean {
    const set = this.inside.get(ball) ?? new Set<string>();
    this.inside.set(ball, set);
    const was = set.has(id);
    if (isIn) set.add(id);
    else set.delete(id);
    return isIn && !was;
  }

  private watch(ball: Ball): void {
    if (ball.on === 'bahn' || ball.on === 'rampe') return;
    if (ball.on === 'loch') {
      if ((ball.s -= 1) <= 0) this.release(ball);
      return;
    }
    if (ball.y < -3) return this.lose(ball);
    // Zu schwach gezogen: zurück auf den Abzug
    if (ball.x > LANE.x - LANE.half && ball.y < LANE.rest && ball.vy <= 0) {
      Object.assign(ball, { on: 'bahn', x: LANE.x, y: LANE.rest, vx: 0, vy: 0, still: 0 });
      return;
    }
    if (!this.launched && ball.x < 23) this.launched = true;
    ball.still = Math.hypot(ball.vx, ball.vy) < 5 && !this.fingers.some(({ spin, angle }) => spin !== 0 || angle > FLIPPER.rest) ? ball.still + 1 : 0;
    if (ball.still > LOST_STEPS) this.shake(ball);
    if (this.isTilted) return;
    if (ball.vy > 40 && ball.y > RAMP_MOUTH.y - 1 && ball.y < RAMP_MOUTH.y + 5 && ball.x > RAMP_MOUTH.minX && ball.x < RAMP_MOUTH.maxX) {
      Object.assign(ball, { on: 'rampe', s: Math.max(ball.y - RAMP_MOUTH.y, 0.01), sv: Math.hypot(ball.vx, ball.vy) });
      return;
    }
    if (near(ball, [HOLE.x, HOLE.y], 1.7) && Math.hypot(ball.vx, ball.vy) < 290) return this.dock(ball);
    TARGETS.forEach(({ x, y, half, side }, i) => {
      if (this.enters(ball, `ziel${i}`, Math.abs(ball.y - y) < half && side * (x - ball.x) < BALL_R + 0.5) && this.knocked[i] > 12) this.knock(i);
    });
    GATES.forEach((gate, i) => {
      if (this.enters(ball, `tor${i}`, near(ball, gate, 2))) this.pass(i);
    });
    LANES.forEach((lane, i) => {
      if (!this.enters(ball, `bahn${i}`, near(ball, lane, 2.2))) return;
      this.gain(i === 0 || i === 3 ? 5000 : 1500);
      this.cue('step');
    });
    if (this.enters(ball, 'spinner', near(ball, SPINNER, 2.6))) {
      this.spinnerSpeed = ball.vy * 0.32;
      this.cue('pick');
      if (ball.vy > 40) ball.orbit = 150;
    }
    if (ball.orbit > 0) {
      ball.orbit -= 1;
      if (ball.x > 16 && ball.y > 92) {
        ball.orbit = 0;
        this.circled();
      }
    }
  }

  private knock(i: number): void {
    this.knocked[i] = 0;
    const points = this.letters[i] ? 1500 : 6000;
    this.gain(points);
    this.feats += 1;
    this.cue('pick');
    this.letters[i] = true;
    this.tell({ id: 'target', points });
    this.progress('target');
    if (!this.letters.every(Boolean)) return;
    this.letters.fill(false);
    this.gain(50_000);
    this.tell({ id: 'komet', points: 50_000 });
    this.cue('level');
    this.isReady = true;
  }

  private pass(i: number): void {
    const isSkill = this.skillGate === i;
    this.launched = true;
    this.gain(isSkill ? 75_000 : 2500);
    this.cue(isSkill ? 'level' : 'pick');
    if (isSkill) this.tell({ id: 'skill', points: 75_000 });
    this.gates[i] = true;
    if (!this.gates.every(Boolean)) return;
    this.gates.fill(false);
    this.times = Math.min(this.times + 1, 6);
    this.gain(20_000);
    this.tell({ id: 'gates', points: 20_000 });
    this.cue('bonus');
  }

  /** Die Flipperknöpfe schieben die Lichter der drei Tore weiter. */
  private shift(by: -1 | 1): void {
    const was = [...this.gates];
    for (let i = 0; i < 3; i += 1) this.gates[(i + by + 3) % 3] = was[i];
  }

  private circled(): void {
    this.feats += 2;
    const points = 25_000 * (this.combo > 0 ? 2 : 1);
    this.combo = 60 * 4;
    this.gain(points);
    this.tell({ id: 'orbit', points });
    this.cue('bonus');
    this.progress('orbit');
  }

  private climbed(): void {
    this.feats += 2;
    if (this.need === 'jackpot') {
      const points = 250_000;
      this.gain(points);
      this.tell({ id: 'jackpot', points });
      this.cue('bigBoom');
      return this.progress('jackpot');
    }
    const points = 30_000 * (this.combo > 0 ? 2 : 1);
    this.combo = 60 * 4;
    this.gain(points);
    this.tell({ id: 'ramp', points });
    this.cue('bonus');
    this.progress('ramp');
  }

  private dock(ball: Ball): void {
    Object.assign(ball, { on: 'loch', x: HOLE.x, y: HOLE.y, vx: 0, vy: 0, h: -1.6, s: 70 });
    this.gain(10_000);
    this.feats += 1;
    this.cue('block');
    if (this.chapter < 0 && this.isReady) {
      ball.s = 130;
      return this.begin();
    }
    this.docks += 1;
    this.tell({ id: 'hole', points: 10_000 });
    // Jedes dritte Andocken bringt eine zweite Kugel ins Spiel.
    if (this.docks % 3 === 0 && !this.isMulti && this.chapter < 0) this.multiply(1);
  }

  private release(ball: Ball): void {
    Object.assign(ball, { on: 'feld', h: 0, x: HOLE.x - 1.2, y: HOLE.y - 1.6, vx: -62 + this.rng.next() * 14, vy: -58, s: 0 });
    this.cue('punch');
  }

  // --- Kapitel ---

  private begin(): void {
    this.isReady = false;
    this.chapter = this.next;
    const { count, seconds, need } = CHAPTERS[this.chapter];
    this.left = count;
    this.clock = seconds * 60 * (this.easy ? 1.5 : 1);
    this.level = this.chapter + 1;
    this.tell({ id: 'chapter', chapter: this.chapter });
    this.cue('level');
    if (need === 'jackpot') this.multiply(2);
  }

  private multiply(more: number): void {
    this.toLaunch += more;
    this.save = Math.max(this.save, 60 * 15);
    this.tell({ id: 'multi' });
    this.cue('level');
  }

  private progress(what: Need): void {
    if (this.need !== what || (this.left -= 1) > 0) return;
    const { chapter } = this;
    const { points } = CHAPTERS[chapter];
    this.gain(points);
    this.finished[chapter] = true;
    this.chapter = -1;
    this.next = (chapter + 1) % CHAPTERS.length;
    this.tell({ id: 'done', chapter, points });
    this.cue('bigBoom');
    // Nach dem dritten Kapitel gibt es eine Kugel obendrauf, nach dem letzten geht die Reise von vorn los.
    if (chapter === 2 && !this.gaveExtra) {
      this.gaveExtra = true;
      this.extras += 1;
      this.tell({ id: 'extra' });
    }
    if (chapter === CHAPTERS.length - 1) this.finished.fill(false);
  }

  private run(): void {
    if (this.chapter < 0) return;
    // Solange eine Kugel im Loch liegt oder neu kommt, steht die Uhr.
    if (this.wait > 0 || this.balls.every(({ on }) => on !== 'feld' && on !== 'rampe')) return;
    if (this.clock % 60 === 0 && this.clock <= 300) this.cue('warn');
    if ((this.clock -= 1) > 0) return;
    this.tell({ id: 'failed', chapter: this.chapter });
    this.chapter = -1;
    // Den Buchstabieren muss man nicht noch einmal: Ein neuer Versuch wartet in der Mondbasis.
    this.isReady = true;
    this.cue('hurt');
  }

  // --- Stupsen, Tilt und Kugelverlust ---

  private nudge(x: Pad['x']): void {
    if (this.isTilted || !this.launched) return;
    this.tilt += 1;
    this.push = x || 1;
    this.cue('drop');
    for (const ball of this.balls) if (ball.on === 'feld') {
      ball.vx += (x || (ball.x > 0 ? -1 : 1)) * 26;
      ball.vy += 24;
    }
    if (this.tilt > TILT_AT) {
      this.isTilted = true;
      this.toLaunch = 0;
      this.tell({ id: 'tilt' });
      this.cue('hurt');
    } else if (this.tilt > TILT_AT - 1) this.tell({ id: 'warn' });
  }

  /** Die Kugel hängt irgendwo fest. Der Automat rüttelt sie frei. */
  private shake(ball: Ball): void {
    ball.still = 0;
    ball.vx = (this.rng.next() - 0.5) * 90;
    ball.vy = 70 + this.rng.next() * 50;
    this.tell({ id: 'search' });
  }

  private lose(ball: Ball): void {
    this.balls.splice(this.balls.indexOf(ball), 1);
    if (this.save > 0 && !this.isTilted) {
      this.toLaunch += 1;
      this.tell({ id: 'saved' });
      this.cue('bonus');
      return;
    }
    if (this.balls.length + this.toLaunch > 0) return;
    const points = this.isTilted ? 0 : this.feats * 1000 * this.times;
    this.tell({ id: 'drain' });
    this.tell({ id: 'bonus', points, times: this.times });
    this.gain(points);
    this.cue('hurt');
    this.feats = 0;
    this.times = 1;
    this.gates.fill(false);
    if (this.extras > 0) this.extras -= 1;
    else {
      this.lives = (this.lives ?? 1) - 1;
      this.turn += 1;
    }
    if (this.lives === 0) return this.end();
    this.wait = 130;
  }
}
