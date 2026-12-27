import { pushOut, type FloorPlan, type Spot } from '../bar/floor';
import { Footfall } from '../bar/Footfall';
import { Walker, type Gait } from '../bar/Walker';
import { Momentum, UPRIGHT, postureOf } from '../characters/posture';
import { walkPace } from '../characters/timing';
import type { ClipId } from '../characters/types';
import type { Guest } from './BarGuest';

export const GAIT_CLIP: Record<Gait, ClipId> = { stand: 'idle', turn: 'turn', walk: 'walk' };
/** Von seinem Platz löst er sich weich, statt zu springen. */
const EDGE_MS = 350;
/** Näher geht er nicht an den Spieler heran. */
const POLITE_M = 0.62;
/** So lange wartet er, dass man Platz macht, dann geht er außen herum. */
const PATIENCE_MS = 1200;

/** Ein stehender Gast geht durch den Raum und irgendwann zurück an seinen Platz. */
export class GuestWalk {
  /** Wieder an seinem Platz. */
  isHome = false;
  private readonly walker: Walker;
  private readonly steps = new Footfall();
  private readonly momentum = new Momentum();
  /** Abstand vom Platz bis dahin, wo Gehen möglich ist. */
  private readonly from: Spot;
  private task: { to: Spot; face: number | Spot } | null = null;
  private ms = 0;
  private waitMs = 0;
  private homeMs: number | null = null;
  private gait: Gait | null = null;

  private readonly carries: boolean;

  /** `keepsGlass`: Er geht zu jemandem, um anzustoßen. */
  constructor(readonly guest: Guest, private readonly plan: FloorPlan, keepsGlass = false) {
    const at = pushOut(plan, guest.at);
    this.walker = new Walker(plan, at, guest.view.root.rotation.y);
    this.walker.tempo = postureOf(guest.view.spec.posture).tempo;
    this.carries = guest.leave(keepsGlass);
    this.from = { x: guest.at.x - at.x, z: guest.at.z - at.z };
  }

  get isBusy(): boolean {
    return this.walker.isBusy;
  }

  /** Wo er steht oder gleich stehen wird. Darum gehen andere herum. */
  get spot(): Spot {
    return this.walker.goal ?? this.walker.at;
  }

  goTo(to: Spot, face: number | Spot): void {
    this.task = { to, face };
    this.waitMs = 0;
    if (!this.guest.isHandling) this.guest.view.reach(null);
    // Dazwischen kann er geworfen oder gegrüßt haben, dann muss der Gang neu beginnen.
    this.gait = null;
    this.walker.setPlan(this.plan);
    this.walker.goTo(to, face);
  }

  /** Bleibt stehen und wendet sich jemandem zu. */
  attend(to: Spot): void {
    const { walker } = this;
    if (walker.goal) walker.stop();
    walker.goTo(walker.at, to);
  }

  /** Nach dem Gespräch dorthin, wohin er wollte. */
  resume(): void {
    if (this.task) this.goTo(this.task.to, this.task.face);
  }

  goHome(): void {
    const { place } = this.guest;
    this.homeMs = 0;
    this.goTo(pushOut(this.plan, place), place.heading);
  }

  /** Ohne Weg zurück an seinen Platz. */
  settle(): void {
    if (this.isHome) return;
    this.isHome = true;
    this.guest.view.lean(UPRIGHT);
    this.guest.settle();
  }

  /** Einmal je Bild. Liefert `true`, wenn ein Fuß aufsetzt. */
  step(dtMs: number, player: Spot | null = null): boolean {
    const { walker, guest, from } = this;
    // Erst das Glas abstellen, dann losgehen.
    if (guest.isHandling) return false;
    this.ms += dtMs;
    if (player && this.isInTheWay(player)) {
      this.waitMs += dtMs;
      if (this.waitMs > PATIENCE_MS && this.task) {
        walker.setPlan({ ...this.plan, pillars: [...this.plan.pillars, { ...player, r: 0.42 }] });
        this.waitMs = -PATIENCE_MS;
      } else if (this.waitMs > 0) {
        this.play('stand');
        guest.view.lean(UPRIGHT);
        return false;
      }
    }
    walker.step(dtMs);
    const left = Math.max(1 - this.ms / EDGE_MS, 0);
    let at = { x: walker.at.x + from.x * left, z: walker.at.z + from.z * left };
    if (this.homeMs !== null && !walker.isBusy) {
      this.homeMs += dtMs;
      const share = Math.min(this.homeMs / EDGE_MS, 1);
      at = { x: walker.at.x + (guest.place.x - walker.at.x) * share, z: walker.at.z + (guest.place.z - walker.at.z) * share };
      if (share === 1) {
        this.settle();
        return false;
      }
    }
    guest.moveTo(at, walker.heading);
    guest.view.lean(this.momentum.step(walker.speed, walker.heading, dtMs));
    this.play(walker.gait);
    const pace = walker.gait === 'walk' ? Math.max(walkPace(walker.speed, guest.view.spec.legScale), 0.45) : null;
    if (pace !== null) guest.view.pace(pace);
    return this.steps.step(dtMs, pace);
  }

  private isInTheWay(player: Spot): boolean {
    const { at, heading, goal } = this.walker;
    if (!goal) return false;
    const [dx, dz] = [player.x - at.x, player.z - at.z];
    return Math.hypot(dx, dz) < POLITE_M && dx * Math.sin(heading) + dz * Math.cos(heading) > 0;
  }

  /** Nur beim Wechsel. Wer steht, darf dazwischen werfen oder jubeln. */
  private play(gait: Gait): void {
    if (gait === this.gait) return;
    this.gait = gait;
    if (this.carries) this.guest.carry(gait !== 'stand');
    this.guest.view.play(this.carries && gait === 'stand' ? 'hold' : GAIT_CLIP[gait], { fadeMs: 200 });
  }
}
