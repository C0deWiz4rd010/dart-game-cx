import type { Rng } from '../rules/rng';
import { STEP_S, clamp } from './core';

/** Spielfeld in Zentimetern, der Ursprung liegt in der Mitte. Du stehst bei +z. */
export const TABLE = { x: 44, z: 82, corner: 15, goal: 17, puck: 4.4, mallet: 6.2 } as const;

export interface Body {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export interface Style {
  /** Höchsttempo der Hand in cm/s. */
  speed: number;
  /** So alt ist, was die Augen melden, in Sekunden. */
  react: number;
  /** Tempo beim Schlag. */
  power: number;
  /** Streuung beim Zielen in Radiant. */
  spread: number;
  /** Anteil der Schläge über die Bande. */
  bank: number;
  /** So weit vor dem Tor wartet die Hand. */
  home: number;
  /** Anteil der Zeit, in der jemand träumt. */
  nap: number;
}

/** Vom Aufwärmgegner bis zur Hallenchefin. Wer jemanden schlägt, darf gegen die nächste Person ran. */
export const HOCKEY_RIVALS = ['heinz', 'kalle', 'bruno', 'mia', 'rex', 'selma', 'lotte'] as const;
export type HockeyRival = (typeof HOCKEY_RIVALS)[number];

export const STYLES: Record<HockeyRival, Style> = {
  heinz: { speed: 82, react: 0.3, power: 150, spread: 0.3, bank: 0.05, home: 12, nap: 0.2 },
  kalle: { speed: 96, react: 0.28, power: 180, spread: 0.27, bank: 0.1, home: 10, nap: 0.04 },
  bruno: { speed: 118, react: 0.22, power: 380, spread: 0.24, bank: 0.05, home: 26, nap: 0 },
  mia: { speed: 184, react: 0.17, power: 270, spread: 0.18, bank: 0.2, home: 30, nap: 0 },
  rex: { speed: 200, react: 0.14, power: 340, spread: 0.15, bank: 0.25, home: 24, nap: 0 },
  selma: { speed: 185, react: 0.12, power: 290, spread: 0.06, bank: 0.7, home: 14, nap: 0 },
  lotte: { speed: 235, react: 0.09, power: 370, spread: 0.07, bank: 0.35, home: 18, nap: 0 }
};

/** Spielt für beide Seiten gleich: Gerechnet wird immer so, als läge das eigene Tor bei −z. */
export class Hand {
  private seen: Body[] = [];
  private nap = 0;
  private aim: { x: number; z: number } | null = null;
  private patience = 0;

  constructor(private readonly style: Style, private readonly rng: Rng, private readonly side: 1 | -1) {}

  /** Träumt gerade. */
  get isNapping(): boolean {
    return this.nap > 0;
  }

  /** Neue Partie oder neuer Anstoß. */
  settle(): void {
    this.seen = [];
    this.aim = null;
  }

  /** Wohin die Hand in diesem Schritt will und wie schnell sie höchstens ist. */
  move(own: Body, pucks: readonly Body[], rage = 1): { vx: number; vz: number } {
    const { style, side } = this;
    const me = { x: own.x * side, z: own.z * side };
    // Am gefährlichsten ist der Puck, der dem eigenen Tor am nächsten ist.
    const real = pucks.map((p) => ({ x: p.x * side, z: p.z * side, vx: p.vx * side, vz: p.vz * side })).sort((a, b) => a.z + a.vz * 0.2 - (b.z + b.vz * 0.2))[0];
    if (!real) return this.toward(me, { x: 0, z: style.home - TABLE.z }, style.speed * 0.6);
    this.seen.push(real);
    if (this.seen.length > Math.round(style.react / STEP_S) + 1) this.seen.shift();
    if (this.nap > 0) {
      this.nap -= STEP_S;
      return { vx: 0, vz: 0 };
    }
    if (style.nap > 0 && this.rng.next() < style.nap * STEP_S * 0.6) this.nap = 0.7 + this.rng.next() * 0.9;
    const puck = this.seen[0];
    const speed = style.speed * rage;
    const gap = TABLE.puck + TABLE.mallet;
    const isMine = puck.z < 4 && Math.abs(puck.vz) < 170 && puck.vz < 60;
    if (!isMine) {
      this.aim = null;
      this.patience = 0;
      return this.toward(me, this.guard(puck), speed);
    }
    // Der Puck liegt hinter der Hand: erst außen herum, sonst gibt es ein Eigentor.
    if (puck.z < me.z + 1) {
      const way = me.x >= puck.x ? 1 : -1;
      const out = Math.abs(puck.x + way * gap) > TABLE.x - TABLE.mallet ? -way : way;
      return this.toward(me, { x: puck.x + out * (gap + 2.5), z: Math.max(puck.z - gap, TABLE.mallet - TABLE.z) }, speed);
    }
    this.patience += STEP_S;
    this.aim ??= this.target(puck);
    const way = { x: this.aim.x - puck.x, z: this.aim.z - puck.z };
    const long = Math.hypot(way.x, way.z);
    const back = { x: puck.x - (way.x / long) * (gap + 5), z: puck.z - (way.z / long) * (gap + 5) };
    const off = Math.hypot(back.x - me.x, back.z - me.z);
    const isBehind = ((puck.x - me.x) * way.x + (puck.z - me.z) * way.z) / long > gap * 0.7 && Math.abs((puck.x - me.x) * way.z - (puck.z - me.z) * way.x) / long < 3.2;
    // Dicht an der eigenen Bande kommt man nicht dahinter. Dann reicht irgendein Schubs.
    if (isBehind || off < 3 || this.patience > 1.3) return this.toward(me, { x: puck.x + (way.x / long) * 6, z: puck.z + (way.z / long) * 6 }, style.power * rage, true);
    return this.toward(me, back, speed);
  }

  /** Wo ein Schuss am eigenen Tor vorbeikäme, mit allen Banden dazwischen. */
  private guard(puck: Body): { x: number; z: number } {
    const line = this.style.home - TABLE.z;
    const room = TABLE.x - TABLE.puck;
    if (puck.vz > -25) return { x: clamp(puck.x * 0.32, -TABLE.goal, TABLE.goal), z: line };
    const time = clamp((line - puck.z) / puck.vz, 0, 1.6);
    const free = puck.x + puck.vx * time + room;
    const lap = 4 * room;
    const at = ((free % lap) + lap) % lap;
    const x = (at > 2 * room ? lap - at : at) - room;
    // Was am Tor vorbeigeht, muss niemand holen.
    return { x: clamp(x, -TABLE.goal - 5, TABLE.goal + 5), z: line };
  }

  private target(puck: Body): { x: number; z: number } {
    const { rng, style } = this;
    const corner = (rng.next() < 0.5 ? -1 : 1) * TABLE.goal * 0.62;
    const room = TABLE.x - TABLE.puck;
    const isBank = rng.next() < style.bank;
    const wall = rng.next() < 0.5 ? -1 : 1;
    const goal = { x: isBank ? wall * 2 * room - corner : corner, z: TABLE.z };
    const turn = (rng.next() + rng.next() - 1) * style.spread;
    const [dx, dz] = [goal.x - puck.x, goal.z - puck.z];
    return { x: puck.x + dx * Math.cos(turn) - dz * Math.sin(turn), z: puck.z + dx * Math.sin(turn) + dz * Math.cos(turn) };
  }

  private toward(me: { x: number; z: number }, to: { x: number; z: number }, speed: number, isThrough = false): { vx: number; vz: number } {
    const [dx, dz] = [to.x - me.x, to.z - me.z];
    const far = Math.hypot(dx, dz);
    if (far < 0.05) return { vx: 0, vz: 0 };
    // Kurz vor dem Ziel wird gebremst, beim Schlag nicht.
    const pace = isThrough ? speed : Math.min(speed, far * 11);
    return { vx: ((dx / far) * pace) * this.side, vz: ((dz / far) * pace) * this.side };
  }
}
