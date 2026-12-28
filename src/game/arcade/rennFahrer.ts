import type { Rng } from '../rules/rng';
import { createRng } from '../rules/rng';
import { IDLE, clamp, type Pad } from './core';
import { Rennen, type Ghost } from './rennen';
import { CANS, CAR, HALF_M, LANES, PACE, pieceAt } from './rennStrecke';

/** Fährt von allein: Vorführung im Stand, Lottes Geist und die Testfahrten. `skill` von 0 bis 1. */
export class Fahrer {
  private want = 0;
  private wobble = 0;
  private rest = 0;
  /** Sekunden, bis es auch auf dem besten Weg kracht. */
  private danger = 9;

  constructor(private readonly skill: number, private readonly rng: Rng) {}

  pad(game: Rennen): Pad {
    const { skill, rng } = this;
    if ((this.rest -= 1) <= 0) {
      this.rest = 6 + (1 - skill) * 26;
      this.want = this.choose(game);
      this.wobble = (rng.next() - 0.5) * (1 - skill) * 0.55;
    }
    const share = game.speed / 68;
    const near = pieceAt(game.at + game.speed * 0.12 * skill).curve;
    // Gegenhalten, was die Kurve gleich hinausträgt.
    const hold = (near * 0.235 * share * share) / (0.35 + 1.3 * Math.min(share, 1.15));
    const steer = clamp(hold * (0.55 + skill * 0.45) + (this.want + this.wobble - game.x) * (2.2 + skill * 2.4), -1, 1);
    const ahead = Math.max(...[20, 45, 70].map((far) => Math.abs(pieceAt(game.at + far).curve)));
    const calm = ahead < 3.4 && Math.abs(game.x) < 0.95;
    return { ...IDLE, point: { x: steer, y: 0 }, a: skill > 0.35 && calm && (game.isTurbo || game.turbo > 0.55), b: (this.danger < 0.55 && share > 0.5) || (skill < 0.5 && ahead > 4.4 && share > 0.92) };
  }

  /** Die freieste Spur, ein bisschen auch die mit dem Kanister. */
  private choose(game: Rennen): number {
    const sight = 0.5 + this.skill * 1.8;
    const lanes = LANES.map((x) => {
      const free = this.clear(game, x, sight);
      let cost = Math.abs(x - game.x) * 0.5 + free.hits * 1.6 + (sight - free.first) * 2;
      CANS.forEach((can, i) => {
        if (!game.isTaken(i) && can.x === x && can.at > game.at && can.at - game.at < game.speed * sight) cost -= 0.9;
      });
      return { x, cost, free };
    }).sort((a, b) => a.cost - b.cost);
    this.danger = lanes[0].free.first < sight ? lanes[0].free.first : 9;
    return lanes[0].x;
  }

  /** Fährt den Spurwechsel im Kopf durch: wann es zum ersten Mal kracht und wie oft. */
  private clear(game: Rennen, to: number, sight: number): { first: number; hits: number } {
    const near = game.rovers.filter(({ at }) => at > game.at - 8 && at < game.at + 150);
    let [first, hits] = [sight, 0];
    for (let t = 0; t < sight; t += 0.12) {
      const x = game.x + clamp(to - game.x, -1.25 * t, 1.25 * t);
      for (const car of near) {
        const { r, long } = CAR[car.kind];
        const gap = car.at + PACE * t - game.at - game.speed * t;
        if (Math.abs(gap) > long / 2 + 2.7) continue;
        const goal = car.shift && (gap < car.shift.near || car.x !== LANES[car.lane]) ? LANES[car.shift.to] : car.x;
        const side = car.x + clamp(goal - car.x, -0.55 * t, 0.55 * t);
        if (Math.abs(side - x) * HALF_M < r + 1.05) {
          first = Math.min(first, t);
          hits += 1;
        }
      }
    }
    return { first, hits };
  }
}

export const testDrive = (skill: number, seed = 1, easy = false): Rennen => {
  const game = new Rennen(easy);
  const driver = new Fahrer(skill, createRng(seed));
  while (!game.over && game.time < 60 * 400) game.step(driver.pad(game));
  return game;
};

/** Gegen sie fährt, wer noch keinen eigenen Rekord hat. */
let lotte: Ghost | null = null;
export const lotteGhost = (): Ghost => (lotte ??= testDrive(0.62, 7).path);
