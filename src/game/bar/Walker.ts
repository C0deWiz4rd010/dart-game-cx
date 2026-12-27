import { BODY_R, clearance, findPath, isStraight, pushOut, type FloorPlan, type Spot } from './floor';

/** Zügiges Gehen in m/s. */
export const WALK_SPEED = 1.25;
/** Ab dieser Weglänge geht es auf Wunsch schneller, in Metern. */
const FAR = 3;
const SPEED_UP = 5;
const SLOW_DOWN = 7;
/** So schnell dreht sich die Figur, in Grad je Sekunde. */
const TURN_SPEED = (430 * Math.PI) / 180;
/** Weiter weg als das dreht sie sich erst auf der Stelle. */
const TURN_FIRST = (65 * Math.PI) / 180;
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

  constructor(
    private plan: FloorPlan,
    public at: Spot,
    public heading: number,
    private readonly body = BODY_R
  ) {}

  /** Wohin sie gerade unterwegs ist. */
  get goal(): Spot | null {
    return this.path[this.path.length - 1] ?? null;
  }

  get isBusy(): boolean {
    return this.path.length > 0 || this.push !== null || this.face !== null || this.pace > 0;
  }

  /** Ein Gast kam dazu oder ging. */
  /** Der Weg dorthin, ohne loszugehen. */
  routeTo(to: Spot): Spot[] {
    return findPath(this.plan, this.at, to, this.body);
  }

  setPlan(plan: FloorPlan): void {
    this.plan = plan;
    if (this.goal) this.path = findPath(plan, this.at, this.goal, this.body);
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
    while (this.path.length > 0 && Math.hypot(this.path[0].x - this.at.x, this.path[0].z - this.at.z) < (this.path.length > 1 ? 0.06 : ARRIVED)) this.path.shift();
    const next = this.path[0] ?? null;
    const wanted = next ? headingTo(this.at, next) : (this.push ?? this.facing(this.face));
    const off = wanted === null ? 0 : angleTo(this.heading, wanted);
    const turned = Math.sign(off) * Math.min(Math.abs(off), TURN_SPEED * dt);
    this.heading = angleTo(0, this.heading + turned);

    const going = next !== null || this.push !== null;
    // Erst umdrehen, dann losgehen. In Kurven etwas langsamer.
    const facing = Math.abs(off) > TURN_FIRST ? 0 : Math.cos(off);
    let top = going ? WALK_SPEED * this.tempo * facing * (next ? this.hurry : this.effort) : 0;
    if (next && this.path.length === 1) top = Math.min(top, Math.sqrt(2 * SLOW_DOWN * 0.5 * Math.hypot(next.x - this.at.x, next.z - this.at.z)));
    this.pace = top > this.pace ? Math.min(this.pace + SPEED_UP * dt, top) : Math.max(this.pace - SLOW_DOWN * dt, top);
    if (!going && this.face !== null && Math.abs(off) < 0.01) this.face = null;

    // Auf dem Weg zählt die Richtung zum Ziel, die Drehung des Körpers holt auf.
    const along = next ? headingTo(this.at, next) : this.heading;
    const far = next ? Math.min(this.pace * dt, Math.hypot(next.x - this.at.x, next.z - this.at.z)) : this.pace * dt;
    const before = this.at;
    const free = { x: before.x + Math.sin(along) * far, z: before.z + Math.cos(along) * far };
    const pushed = pushOut(this.plan, free, this.body);
    // Wo nur ein Sprung heraushilft, bleibt sie lieber stehen.
    if (Math.hypot(pushed.x - before.x, pushed.z - before.z) < far + 0.02 || clearance(this.plan, before, this.body) < -0.005) this.at = pushed;
    const moved = Math.hypot(this.at.x - before.x, this.at.z - before.z);
    // Gegen eine Wand läuft niemand weiter: Das Tempo folgt dem, was wirklich vorangeht.
    this.speed = Math.min(this.pace, moved / dt);
    this.stuckMs = going && this.pace > 0.2 && moved < far * 0.2 ? this.stuckMs + dt * 1000 : 0;
    if (this.stuckMs > 400) this.path = [];
    this.gait = this.speed > 0.12 ? 'walk' : Math.abs(off) > 0.12 ? 'turn' : 'stand';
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
