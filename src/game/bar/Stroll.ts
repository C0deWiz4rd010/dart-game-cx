import { FollowCamera } from './camera';
import type { FloorPlan, Spot } from './floor';
import { Walker } from './Walker';

/** Tasten: vorwärts, seitwärts und Blick drehen, je −1 bis 1. */
export interface Steering {
  ahead: number;
  side: number;
  turn: number;
  /** Mit der Umschalttaste oder dem Daumenknopf am Anschlag geht es schneller. */
  run?: boolean;
}

/** So viel schneller als Gehen. */
const RUN = 1.75;
/** Weite angetippte Wege geht sie zügiger. */
const HURRY = 1.4;

export const NO_KEYS: Steering = { ahead: 0, side: 0, turn: 0 };

/** Nach der Ankunft dreht sich die Kamera noch so lange mit. */
const SETTLE_MS = 1700;
/** Blick drehen mit den Pfeiltasten, Bogenmaß je Millisekunde. */
const KEY_TURN = 0.0021;

/** Figur und Kamera zusammen: Wer tippt, dem folgt die Kamera. Wer mit Tasten geht, lenkt sie selbst. */
export class Stroll {
  readonly walker: Walker;
  readonly look: FollowCamera;
  keys: Steering = NO_KEYS;
  /** So lange geht niemand mehr und niemand dreht den Blick. */
  idleMs = 0;
  private settleMs = 0;
  /** Zuletzt mit Tasten gegangen. Die Gehrichtung hängt dann am Blick, die Kamera liefe ihr im Kreis hinterher. */
  private byHand = false;

  constructor(plan: FloorPlan, at: Spot, heading: number) {
    this.walker = new Walker(plan, at, heading);
    this.look = new FollowCamera(heading);
  }

  /** Geht zu einem Punkt. `face` ist die Blickrichtung am Ziel oder der Punkt, den sie dort anschaut. */
  goTo(to: Spot, face: number | Spot | null): Spot | null {
    this.byHand = false;
    this.look.release();
    return this.walker.goTo(to, face, HURRY);
  }

  /** Bleibt stehen, wo sie ist, und schaut dorthin. */
  face(at: Spot): void {
    this.byHand = false;
    this.keys = NO_KEYS;
    this.look.release();
    this.walker.turnTo(at);
  }

  /** Beim Betreten eines Raums: stellt sie an die Tür, die Kamera steht sofort dahinter. */
  place(at: Spot, heading: number): void {
    this.byHand = false;
    this.settleMs = 0;
    this.walker.place(at, heading);
    this.look.snap(heading);
  }

  /** Ohne Weg und ohne Kamerafahrt. */
  jumpTo(to: Spot, face: number | Spot | null): void {
    this.byHand = false;
    this.settleMs = 0;
    this.walker.jumpTo(to, face);
    this.look.snap(this.walker.heading);
  }

  /** Liefert `true` in dem Augenblick, in dem sie ankommt. */
  step(dtMs: number, calm: boolean): boolean {
    const { walker, look } = this;
    const { ahead, side, turn, run } = this.keys;
    if (turn !== 0) look.drag(-turn * KEY_TURN * dtMs, 0);
    look.glide(dtMs, calm);
    if (ahead !== 0 || side !== 0) {
      this.byHand = true;
      look.talking = false;
      walker.steer(look.yaw + Math.atan2(-side, ahead), Math.min(Math.hypot(ahead, side), 1) * (run ? RUN : 1));
    } else {
      walker.steer(null);
    }
    const busy = walker.isBusy;
    walker.step(dtMs);
    this.settleMs = this.byHand ? 0 : busy ? SETTLE_MS : Math.max(this.settleMs - dtMs, 0);
    this.idleMs = busy || turn !== 0 ? 0 : this.idleMs + dtMs;
    if (!calm) look.follow(dtMs, walker.heading, this.settleMs > 0 && turn === 0);
    return busy && !walker.isBusy;
  }
}
