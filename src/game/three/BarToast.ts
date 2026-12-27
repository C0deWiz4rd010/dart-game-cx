import * as THREE from 'three';
import { clearance, type FloorPlan, type Pillar, type Spot } from '../bar/floor';
import { footprint } from '../bar/guests';
import type { Guest } from './BarGuest';
import { GuestWalk } from './GuestWalk';

/** So weit stehen beide auseinander, wenn die Gläser sich treffen. */
const CLOSE_M = 0.92;
/** Weiter weg heben beide nur das Glas. */
const REACH_M = 1.15;
/** Halbe Breite eines Glases am Rand. */
const RIM_M = 0.043;
const TOUCH_MS = 460;
const APART_MS = 680;
const SIP_MS = 950;

/** Zwei Gäste stoßen an. Wer steht, geht mit seinem Glas zum anderen hinüber. */
export class BarToast {
  onClink: () => void = () => undefined;
  onStep: (at: Spot) => void = () => undefined;
  private walk: GuestWalk | null = null;
  private pair: readonly Guest[] = [];
  /** Zeit seit dem Heben der Gläser, `null` noch nicht so weit. */
  private ms: number | null = null;
  private isWaiting = false;

  /** Unterwegs zum anderen, dort oder auf dem Rückweg. */
  has(guest: Guest): boolean {
    return this.walk?.guest === guest;
  }

  get isOn(): boolean {
    return this.walk !== null || this.pair.length > 0;
  }

  get pillars(): Pillar[] {
    return this.walk ? [{ ...this.walk.spot, r: 0.27 }] : [];
  }

  /** Das Gespräch beginnt, also ist noch Zeit für den Weg. */
  begin(pair: readonly Guest[], plan: FloorPlan): void {
    if (this.walk) return;
    const walker = pair.find((guest) => guest.isStanding && guest.hasGlass);
    const other = pair.find((guest) => guest !== walker);
    if (!walker || !other?.hasGlass) return;
    // Dort, wohin der andere ohnehin schaut. Ist es da zu eng, etwas daneben.
    const free: FloorPlan = { ...plan, pillars: [...plan.pillars, footprint(other.place)] };
    const { x, z } = other.at;
    const spot = [0, 0.45, -0.45, 0.8, -0.8]
      .map((turn) => ({ x: x + Math.sin(other.place.heading + turn) * CLOSE_M, z: z + Math.cos(other.place.heading + turn) * CLOSE_M }))
      .find((at) => clearance(free, at) > 0.02);
    if (!spot) return;
    this.walk = new GuestWalk(walker, free, true);
    this.walk.goTo(spot, other.at);
  }

  /** Jetzt die Gläser. Wer noch geht, darf erst ankommen. */
  raise(pair: readonly Guest[]): void {
    this.pair = pair;
    this.ms = null;
    this.isWaiting = true;
  }

  /** Das Gespräch ist vorbei oder jemand hat etwas anderes vor. */
  end(): void {
    this.pair.forEach(({ view }) => view.reach(null));
    this.pair = [];
    this.ms = null;
    this.isWaiting = false;
    this.walk?.goHome();
  }

  /** Der Spieler nimmt ihn mit an die Scheibe. */
  take(guest: Guest): void {
    if (this.has(guest)) this.walk = null;
    this.end();
  }

  /** Wer angesprochen wird, steht sofort an seinem Platz. */
  hurryHome(guest: Guest): void {
    if (!this.has(guest)) return;
    this.walk?.settle();
    this.walk = null;
    this.end();
  }

  /** Sofort Schluss, etwa wenn die Gäste wechseln. */
  abort(): void {
    this.walk?.settle();
    this.walk = null;
    this.end();
  }

  update(dtMs: number, player: Spot): void {
    const { walk } = this;
    if (walk) {
      if (walk.step(dtMs, player)) this.onStep(walk.guest.at);
      if (walk.isHome) this.walk = null;
    }
    if (this.isWaiting && !walk?.isBusy) {
      this.isWaiting = false;
      this.ms = 0;
      this.hold(0.1, -0.05);
    }
    if (this.ms === null) return;
    const before = this.ms;
    this.ms += dtMs;
    const passes = (ms: number): boolean => before < ms && (this.ms as number) >= ms;
    if (passes(TOUCH_MS - 170)) this.hold(0, 0);
    if (passes(TOUCH_MS)) this.onClink();
    if (passes(APART_MS)) this.hold(0.07, 0.03);
    if (!passes(SIP_MS)) return;
    this.ms = null;
    this.pair.forEach((guest) => {
      guest.view.reach(null);
      guest.sip();
    });
    this.pair = [];
  }

  /** `gap` ist der Abstand jedes Glases zur Mitte, `up` die Höhe über dem Treffpunkt. */
  private hold(gap: number, up: number): void {
    const [a, b] = this.pair;
    if (!a || !b) return;
    const [dx, dz] = [b.at.x - a.at.x, b.at.z - a.at.z];
    const distance = Math.hypot(dx, dz);
    const isNear = distance <= REACH_M;
    const height = Math.min(a.headY, b.headY);
    for (const [guest, sign] of [[a, 1], [b, -1]] as const) {
      if (!guest.hasGlass) continue;
      const to = new THREE.Vector3((dx / distance) * sign, 0, (dz / distance) * sign);
      // Aus der Ferne reicht ein erhobenes Glas in Richtung des anderen.
      const along = isNear ? distance / 2 - RIM_M - gap : 0.46 - gap;
      const at = new THREE.Vector3(guest.at.x, (isNear ? height * 0.8 : guest.headY * 0.92) + up, guest.at.z).addScaledVector(to, along);
      guest.view.reach({ side: 'R', touch: 'glass', of: 'world', at, along: to, thumb: new THREE.Vector3(0, 1, 0).addScaledVector(to, 0.22), curl: 0.6 });
    }
  }
}
