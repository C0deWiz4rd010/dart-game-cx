import { smooth } from '../systems/spring';
import { BODY_R, clearance, ease, findPath, isStraight, pushOut, slideOut, type FloorPlan, type Spot } from './floor';

/** Zügiges Gehen in m/s. */
export const WALK_SPEED = 1.25;
/** Ab dieser Weglänge geht es auf Wunsch schneller, in Metern. */
const FAR = 3;
const SPEED_UP = 5;
const SLOW_DOWN = 7.5;
/** So schnell dreht sich die Figur, in Grad je Sekunde. */
const TURN_SPEED = (430 * Math.PI) / 180;
/** Die Drehung kommt weich in Gang und läuft weich aus: Anlauf in Bogenmaß/s², Auslauf je Bogenmaß Rest. */
const TURN_UP = 70;
const TURN_EASE = 13;
const TURN_LEAST = 0.6;
/** Bis hierhin geht sie im Bogen los, darüber dreht sie sich erst auf der Stelle. */
const TURN_FIRST = { from: (50 * Math.PI) / 180, to: (105 * Math.PI) / 180 };
/** So schnell schwenkt die Laufrichtung. Ein Haken wird damit zur Kurve. */
const COURSE_EASE = 14;
const COURSE_SPEED = 9;
/** Mit so viel Tempo je Meter Abstand darf sie noch auf ein Hindernis zu. Auf einem berechneten Weg geht es knapper vorbei. */
const SOFT = 9;
const SOFT_ON_PATH = 26;
/** Das Schrittempo folgt dem echten Vorankommen gedämpft, sonst zappeln die Beine an Kanten. */
const STRIDE_EASE = 16;
/** Auch in einer Klemme bleibt sie nicht von einem Bild aufs andere stehen. */
const DRIFT_EASE = 30;
const ARRIVED = 0.02;
/** So nah gilt ein Punkt als erreichbar. */
const STEP = 0.6;

export type Gait = 'stand' | 'turn' | 'walk';

/** Kürzester Weg von einem Winkel zum anderen, −π bis π. */
export const angleTo = (from: number, to: number): number => {
  const d = (to - from) % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d;
};

/** Blickrichtung von einem Punkt zum anderen. 0 schaut zur Theke, π zur Scheibe. */
export const headingTo = (from: Spot, to: Spot): number => Math.atan2(to.x - from.x, to.z - from.z);

/** Bewegt eine Figur über den Boden, entweder einen Weg entlang oder in eine gehaltene Richtung. */
export class Walker {
  /** So schnell kommt sie wirklich voran. Danach richten sich die Schritte. */
  speed = 0;
  /** So schnell will sie gehen. Getrennt gehalten, sonst bremst sie an einer Wand entlang bis zum Stillstand. */
  private pace = 0;
  gait: Gait = 'stand';
  /** Eigenes Tempo dieser Figur. */
  tempo = 1;
  private path: Spot[] = [];
  private push: number | null = null;
  /** Anteil am üblichen Tempo, solange eine Richtung gehalten wird. */
  private effort = 1;
  /** Anteil am üblichen Tempo auf einem Weg. */
  private hurry = 1;
  /** Blickrichtung nach der Ankunft, oder der Punkt, den sie dort anschaut. */
  private face: number | Spot | null = null;
  private stuckMs = 0;
  /** Drehung in Bogenmaß/s. */
  private spin = 0;
  /** Laufrichtung. Sie schwenkt etwas nach, dadurch gibt es keine Ecken. */
  private course = 0;
  /** Wirkliche Bewegung in m/s. */
  private drift: Spot = { x: 0, z: 0 };

  constructor(
    private plan: FloorPlan,
    public at: Spot,
    public heading: number,
    private readonly body = BODY_R
  ) {
    this.course = heading;
  }

  /** Wohin sie gerade unterwegs ist. */
  get goal(): Spot | null {
    return this.path[this.path.length - 1] ?? null;
  }

  get isBusy(): boolean {
    return this.path.length > 0 || this.push !== null || this.face !== null || this.pace > 0;
  }

  /** Der Weg dorthin, ohne loszugehen. */
  routeTo(to: Spot): Spot[] {
    return findPath(this.plan, this.at, to, this.body);
  }

  /** Ein Gast kam dazu oder ging. Einen neuen Weg braucht es nur, wenn er auf dem alten steht. */
  setPlan(plan: FloorPlan): void {
    this.plan = plan;
    if (this.goal && !this.isFree(plan)) this.path = findPath(plan, this.at, this.goal, this.body);
  }

  /** Ist der restliche Weg noch frei? */
  private isFree(plan: FloorPlan): boolean {
    return this.path.every((spot, i) => isStraight(plan, this.path[i - 1] ?? this.at, spot, this.body - 0.01));
  }

  /** Geht zu einem Punkt, oder so nah heran, wie es geht. `face` ist die Blickrichtung am Ziel oder der Punkt, den sie dort anschaut. Auf weiten Wegen gilt `hurry`. */
  goTo(to: Spot, face: number | Spot | null = null, hurry = 1): Spot | null {
    this.push = null;
    this.path = findPath(this.plan, this.at, to, this.body);
    const metres = this.path.reduce((sum, spot, i) => sum + Math.hypot(spot.x - (this.path[i - 1] ?? this.at).x, spot.z - (this.path[i - 1] ?? this.at).z), 0);
    this.hurry = metres > FAR ? hurry : 1;
    this.face = face;
    this.stuckMs = 0;
    return this.goal;
  }

  /** Neues Ziel unterwegs. Das Tempo bleibt, auch wenn der Rest kurz ist. */
  redirect(to: Spot, face: number | Spot | null): void {
    const { hurry } = this;
    this.goTo(to, face);
    this.hurry = hurry;
  }

  /** Bleibt stehen und dreht sich zu einem Punkt. */
  turnTo(face: Spot): void {
    this.path = [];
    this.push = null;
    this.face = face;
  }

  /** Setzt sie ohne Weg ans Ziel. */
  jumpTo(to: Spot, face: number | Spot | null = null): void {
    const path = findPath(this.plan, this.at, to, this.body);
    const from = path[path.length - 2] ?? this.at;
    const end = path[path.length - 1];
    if (end) {
      this.heading = headingTo(from, end);
      this.at = end;
    }
    this.stop();
    this.heading = this.facing(face) ?? this.heading;
  }

  /**
   * Stellt sie an einen Platz, egal wo sie vorher war. Beim Wechsel in einen anderen Raum gilt die alte Stelle nichts mehr:
   * Im neuen Raum kann dort eine Nische hinter einem Tisch sein, aus der kein Weg herausführt.
   */
  place(at: Spot, heading: number): void {
    this.stop();
    this.at = pushOut(this.plan, at, this.body);
    this.heading = heading;
  }

  /** Kommt sie von hier bis auf einen Schritt an einen Punkt heran? */
  reaches(to: Spot): boolean {
    const end = findPath(this.plan, this.at, to, this.body).pop() ?? this.at;
    return Math.hypot(end.x - to.x, end.z - to.z) < STEP;
  }

  /** Geht in eine Richtung, solange sie gehalten wird. `null` lässt los. */
  steer(heading: number | null, effort = 1): void {
    this.effort = effort;
    if (heading !== null) {
      this.path = [];
      this.face = null;
    }
    this.push = heading;
  }

  stop(): void {
    this.path = [];
    this.push = null;
    this.face = null;
    this.pace = 0;
    this.drift = { x: 0, z: 0 };
    this.spin = 0;
    this.speed = 0;
    this.gait = 'stand';
  }

  step(dtMs: number): void {
    // In kurzen Stücken, sonst ginge sie nach einem Ruckler durch einen Hocker.
    for (let left = Math.min(dtMs, 250); left > 0; left -= 20) this.slice(Math.min(left, 20) / 1000);
  }

  private facing(face: number | Spot | null): number | null {
    return face !== null && typeof face === 'object' ? headingTo(this.at, face) : face;
  }

  private slice(dt: number): void {
    this.passCorners();
    const next = this.path[0] ?? null;
    const wanted = next ? headingTo(this.at, next) : (this.push ?? this.facing(this.face));
    const off = wanted === null ? 0 : angleTo(this.heading, wanted);
    this.rotate(off, dt);

    const going = next !== null || this.push !== null;
    const left = next ? Math.hypot(next.x - this.at.x, next.z - this.at.z) : 0;
    // Erst umdrehen, dann losgehen. In Kurven etwas langsamer.
    const facing = 1 - smooth(Math.abs(off), TURN_FIRST.from, TURN_FIRST.to);
    let top = going ? WALK_SPEED * this.tempo * facing * (next ? this.hurry : this.effort) : 0;
    if (next && this.path.length === 1) top = Math.min(top, Math.sqrt(SLOW_DOWN * left));
    const starts = this.pace < 0.08;
    this.pace = top > this.pace ? Math.min(this.pace + SPEED_UP * dt, top) : Math.max(this.pace - SLOW_DOWN * dt, top);
    if (!going && this.face !== null && Math.abs(off) < 0.01) this.face = null;

    // Kurz vor dem Ziel zählt nur noch die Richtung dorthin, sonst liefe sie knapp vorbei.
    const bend = wanted === null || !going ? 0 : angleTo(this.course, wanted);
    if (starts || (this.path.length === 1 && left < 0.2)) this.course = going && wanted !== null ? wanted : this.course;
    else this.course = angleTo(0, this.course + Math.sign(bend) * Math.min(Math.abs(bend) * (1 - Math.exp(-COURSE_EASE * dt)), COURSE_SPEED * dt));
    const pace = next && this.path.length === 1 ? Math.min(this.pace, left / dt) : this.pace;
    const before = this.at;
    const wish = ease(this.plan, before, { x: Math.sin(this.course) * pace, z: Math.cos(this.course) * pace }, next ? SOFT_ON_PATH : SOFT, this.body);
    const share = this.pace === 0 || (next && this.path.length === 1 && left < 0.2) ? 1 : 1 - Math.exp(-DRIFT_EASE * dt);
    const by = { x: this.drift.x + (wish.x - this.drift.x) * share, z: this.drift.z + (wish.z - this.drift.z) * share };
    this.drift = by;
    const far = Math.hypot(by.x, by.z) * dt;
    const isIn = clearance(this.plan, before, this.body) < -0.005;
    const free = { x: before.x + by.x * dt, z: before.z + by.z * dt };
    // Wo nur ein Sprung heraushilft, bleibt sie lieber stehen.
    const pushed = isIn ? pushOut(this.plan, free, this.body) : slideOut(this.plan, free, this.body);
    if (pushed && (isIn || Math.hypot(pushed.x - before.x, pushed.z - before.z) < far + 0.02)) this.at = pushed;
    const moved = Math.hypot(this.at.x - before.x, this.at.z - before.z);
    // Gegen eine Wand läuft niemand weiter: Das Tempo folgt dem, was wirklich vorangeht.
    this.speed += (Math.min(this.pace, moved / dt) - this.speed) * (1 - Math.exp(-STRIDE_EASE * dt));
    if (this.pace === 0 && this.speed < 0.02) this.speed = 0;
    this.stuckMs = going && this.pace > 0.2 && moved < this.pace * dt * 0.2 ? this.stuckMs + dt * 1000 : 0;
    if (this.stuckMs > 400) this.path = [];
    this.gait = this.speed > 0.12 ? 'walk' : Math.abs(off) > 0.12 ? 'turn' : 'stand';
  }

  /** Hinter einer Ecke geht es weiter, sobald man den nächsten Punkt gerade erreicht. */
  private passCorners(): void {
    const { path } = this;
    while (path.length > 1 && (Math.hypot(path[0].x - this.at.x, path[0].z - this.at.z) < 0.06 || isStraight(this.plan, this.at, path[1], this.body))) path.shift();
    if (path.length === 1 && Math.hypot(path[0].x - this.at.x, path[0].z - this.at.z) < ARRIVED) path.shift();
  }

  private rotate(off: number, dt: number): void {
    const wish = off === 0 ? 0 : Math.sign(off) * Math.min(Math.max(Math.abs(off) * TURN_EASE, TURN_LEAST), TURN_SPEED);
    // Schneller werden braucht Anlauf, langsamer wird sie von selbst weich.
    const speedsUp = Math.abs(wish) > Math.abs(this.spin) || wish * this.spin < 0;
    this.spin = speedsUp || off === 0 ? this.spin + Math.sign(wish - this.spin) * Math.min(Math.abs(wish - this.spin), TURN_UP * dt) : wish;
    const by = this.spin * dt;
    // Am Ziel ist Schluss, sie schwingt nicht darüber hinaus.
    const over = off !== 0 && by * off > 0 && Math.abs(by) >= Math.abs(off);
    if (over) this.spin = 0;
    this.heading = angleTo(0, this.heading + (over ? off : by));
  }

  /** Steht sie frei? Nur zum Prüfen. */
  get clearance(): number {
    return clearance(this.plan, this.at, this.body);
  }

  /** Kommt sie auf geradem Weg dorthin? */
  sees(to: Spot): boolean {
    return isStraight(this.plan, this.at, to, 0.02);
  }
}
