import type { Rng } from '../rules/rng';
import { Game, clamp, type Pad } from './core';

/** Spielfeld in Bildpunkten. */
export const W = 160;
export const H = 200;
export const SHIP_Y = 182;

export type FoeKind = 'qualle' | 'krabbe' | 'auge';
export interface Foe {
  kind: FoeKind;
  x: number;
  y: number;
  /** Platz in der Formation. */
  col: number;
  row: number;
  mode: 'enter' | 'hold' | 'dive';
  /** Schritte in dieser Bewegung. */
  t: number;
  side: 1 | -1;
  hp: number;
}
export interface Boss {
  x: number;
  y: number;
  hp: number;
  max: number;
  t: number;
  /** Leuchtet kurz auf, wenn er getroffen wurde. */
  hit: number;
}
export type GiftKind = 'doppel' | 'schild' | 'bombe';
interface Thing {
  x: number;
  y: number;
}

const POINTS: Record<FoeKind, number> = { qualle: 50, krabbe: 80, auge: 120 };
const SHIP_SPEED = 1.75;
const SHOT_SPEED = 4.2;
const SAFE = 110;
const GIFTS: readonly GiftKind[] = ['doppel', 'schild', 'bombe'];
const BOSS_EVERY = 4;
const near = (a: Thing, b: Thing, w: number, h: number): boolean => Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h;

/** „Weltraum“: Eine Formation fliegt ein, pendelt und stürzt sich herab. Jede vierte Welle bringt die Mutterqualle mit. */
export class Weltraum extends Game {
  ship = { x: W / 2, safe: SAFE, doppel: 0, schild: false };
  shots: Thing[] = [];
  bombs: (Thing & { dx: number; dy: number })[] = [];
  foes: Foe[] = [];
  gifts: (Thing & { kind: GiftKind })[] = [];
  blasts: (Thing & { t: number; big: boolean })[] = [];
  boss: Boss | null = null;
  /** Treffer hintereinander ohne Fehlschuss. Alle acht steigt der Faktor. */
  chain = 0;
  private heat = 0;
  private pause = 60;
  private nextLife = 10000;

  constructor(private readonly rng: Rng, private readonly easy = false) {
    super();
    this.lives = easy ? 5 : 3;
    this.wave();
  }

  get factor(): number {
    return Math.min(1 + Math.floor(this.chain / 8), 5);
  }

  /** Wo die Formation gerade steht. */
  slot({ col, row }: Pick<Foe, 'col' | 'row'>): Thing {
    return { x: W / 2 + (col - 3.5) * 16 + Math.sin(this.time * 0.014) * 14, y: 26 + row * 15 + Math.sin(this.time * 0.03 + col) * 1.5 };
  }

  private wave(): void {
    this.foes = [];
    this.boss = null;
    if (this.level % BOSS_EVERY === 0) {
      const max = (this.easy ? 22 : 30) + 8 * Math.floor(this.level / BOSS_EVERY);
      this.boss = { x: W / 2, y: -30, hp: max, max, t: 0, hit: 0 };
      this.cue('warn');
    }
    const rows = this.boss ? 1 : Math.min(3 + Math.floor(this.level / 3), 5);
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const kind: FoeKind = row === 0 && this.level > 1 ? 'auge' : (row + this.level) % 2 ? 'krabbe' : 'qualle';
        const side = row % 2 ? 1 : -1;
        this.foes.push({ kind, col, row: row + (this.boss ? 3 : 0), side, mode: 'enter', t: -(row * 40 + col * 7), x: -20, y: -20, hp: kind === 'auge' && this.level > 5 ? 2 : 1 });
      }
    }
  }

  private gain(points: number): void {
    this.score += points;
    if (this.score < this.nextLife) return;
    this.nextLife += 20000;
    this.lives = Math.min((this.lives ?? 0) + 1, 6);
    this.cue('bonus');
  }

  private blast(at: Thing, big = false): void {
    this.blasts.push({ x: at.x, y: at.y, t: 0, big });
    this.cue(big ? 'bigBoom' : 'boom');
  }

  protected tick(pad: Pad): void {
    this.fly(pad);
    this.moveFoes();
    this.moveBoss();
    this.collide();
    for (const shot of this.shots) shot.y -= SHOT_SPEED;
    if (this.shots.some(({ y }) => y < -6)) this.chain = Math.max(this.chain - 2, 0);
    this.shots = this.shots.filter(({ y }) => y >= -6);
    for (const bomb of this.bombs) {
      bomb.x += bomb.dx;
      bomb.y += bomb.dy;
    }
    this.bombs = this.bombs.filter(({ x, y }) => y < H + 6 && x > -6 && x < W + 6);
    for (const gift of this.gifts) gift.y += 0.8;
    this.gifts = this.gifts.filter(({ y }) => y < H + 8);
    for (const blast of this.blasts) blast.t += 1;
    this.blasts = this.blasts.filter(({ t, big }) => t < (big ? 40 : 22));
    if (this.foes.length > 0 || this.boss) return;
    this.pause -= 1;
    if (this.pause > 0) return;
    this.pause = 70;
    this.level += 1;
    this.gain(250 * this.level);
    this.cue('level');
    this.wave();
  }

  private fly({ x, a, point }: Pad): void {
    const { ship } = this;
    // Der Finger zieht das Schiff hinter sich her, ohne dass es springt.
    const want = point ? clamp((point.x - ship.x) / SHIP_SPEED, -1, 1) * 1.35 : x;
    ship.x = clamp(ship.x + want * SHIP_SPEED, 9, W - 9);
    ship.safe = Math.max(ship.safe - 1, 0);
    ship.doppel = Math.max(ship.doppel - 1, 0);
    this.heat = Math.max(this.heat - 1, 0);
    // Wer den Finger auf dem Bildschirm hat, schießt von selbst.
    if (!(a || point) || this.heat > 0) return;
    this.heat = this.easy ? 12 : 15;
    if (ship.doppel > 0) this.shots.push({ x: ship.x - 5, y: SHIP_Y - 6 }, { x: ship.x + 5, y: SHIP_Y - 6 });
    else this.shots.push({ x: ship.x, y: SHIP_Y - 9 });
    this.cue('shot');
  }

  private drop(from: Thing, aim = 0.45): void {
    const speed = (this.easy ? 0.9 : 1.1) + Math.min(this.level * 0.05, 0.7);
    const dx = clamp((this.ship.x - from.x) / 130, -1, 1) * aim;
    this.bombs.push({ x: from.x, y: from.y + 5, dx, dy: speed });
  }

  private moveFoes(): void {
    const holding = this.foes.filter(({ mode }) => mode === 'hold');
    const divers = this.foes.filter(({ mode }) => mode === 'dive').length;
    const most = Math.min(1 + Math.floor(this.level / 2), this.easy ? 2 : 4);
    if (divers < most && holding.length > 0 && this.rng.next() < 0.012 + this.level * 0.002) {
      const one = holding[Math.floor(this.rng.next() * holding.length)];
      one.mode = 'dive';
      one.t = 0;
      one.side = one.x < W / 2 ? 1 : -1;
    }
    for (const foe of this.foes) {
      foe.t += 1;
      const home = this.slot(foe);
      if (foe.mode === 'hold') {
        foe.x = home.x;
        foe.y = home.y;
      } else if (foe.mode === 'enter') {
        if (foe.t < 0) continue;
        // Ein Bogen von der Seite, der in den eigenen Platz mündet.
        const u = Math.min(foe.t / 85, 1);
        const swing = Math.sin(u * Math.PI);
        foe.x = (W / 2 + foe.side * 95) * (1 - u) + home.x * u - foe.side * swing * 46;
        foe.y = 120 * (1 - u) + home.y * u + swing * 28 * (1 - u);
        if (u >= 1) foe.mode = 'hold';
      } else {
        foe.y += 1.05 + Math.min(this.level * 0.06, 0.8);
        foe.x = clamp(foe.x + foe.side * Math.cos(foe.t * 0.055) * 1.7, 6, W - 6);
        if (foe.t === 28 || (foe.t === 58 && this.level > 3)) this.drop(foe);
        if (foe.y > H + 10) {
          foe.mode = 'enter';
          foe.t = 0;
        }
      }
    }
    if (holding.length > 0 && this.rng.next() < 0.004 + this.level * 0.0012) this.drop(holding[Math.floor(this.rng.next() * holding.length)], 0.2);
  }

  private moveBoss(): void {
    const { boss } = this;
    if (!boss) return;
    boss.t += 1;
    boss.hit = Math.max(boss.hit - 1, 0);
    boss.y = Math.min(boss.y + 0.5, 38);
    boss.x = W / 2 + Math.sin(boss.t * 0.017) * 44;
    const angry = boss.hp < boss.max / 2;
    if (boss.t > 80 && boss.t % (angry ? 60 : 95) === 0) {
      for (const dx of angry ? [-0.9, -0.45, 0, 0.45, 0.9] : [-0.6, 0, 0.6]) this.bombs.push({ x: boss.x, y: boss.y + 14, dx, dy: 1.15 });
      this.cue('drop');
    }
  }

  private collide(): void {
    const { ship } = this;
    for (const shot of [...this.shots]) {
      const foe = this.foes.find((one) => near(one, shot, 7, 7));
      const { boss } = this;
      if (!foe && !(boss && near(boss, shot, 20, 13))) continue;
      this.shots.splice(this.shots.indexOf(shot), 1);
      this.chain += 1;
      if (foe) {
        foe.hp -= 1;
        if (foe.hp > 0) continue;
        this.foes.splice(this.foes.indexOf(foe), 1);
        this.blast(foe);
        this.gain(POINTS[foe.kind] * (foe.mode === 'dive' ? 2 : 1) * this.factor);
        if (this.rng.next() < 0.07) this.gifts.push({ x: foe.x, y: foe.y, kind: GIFTS[Math.floor(this.rng.next() * GIFTS.length)] });
      } else if (boss) {
        boss.hp -= 1;
        boss.hit = 5;
        this.gain(10 * this.factor);
        if (boss.hp > 0) continue;
        this.blast(boss, true);
        this.boss = null;
        this.bombs = [];
        this.gain(2000);
        this.gifts.push({ x: boss.x, y: boss.y, kind: 'doppel' });
      }
    }
    for (const gift of [...this.gifts]) {
      if (!near(gift, { x: ship.x, y: SHIP_Y }, 12, 10)) continue;
      this.gifts.splice(this.gifts.indexOf(gift), 1);
      this.cue('pick');
      if (gift.kind === 'doppel') ship.doppel = 600;
      else if (gift.kind === 'schild') ship.schild = true;
      else {
        this.bombs = [];
        for (const foe of this.foes.filter(({ mode }) => mode === 'dive')) {
          this.foes.splice(this.foes.indexOf(foe), 1);
          this.blast(foe);
          this.gain(POINTS[foe.kind]);
        }
      }
    }
    if (ship.safe > 0) return;
    const at = { x: ship.x, y: SHIP_Y };
    const bomb = this.bombs.find((one) => near(one, at, 6, 6));
    const crash = this.foes.find((one) => one.mode === 'dive' && near(one, at, 11, 10));
    if (!bomb && !crash) return;
    if (bomb) this.bombs.splice(this.bombs.indexOf(bomb), 1);
    if (crash) {
      this.foes.splice(this.foes.indexOf(crash), 1);
      this.blast(crash);
    }
    ship.safe = SAFE;
    if (ship.schild) {
      ship.schild = false;
      this.cue('block');
      return;
    }
    this.blast(at, true);
    this.cue('hurt');
    this.chain = 0;
    ship.doppel = 0;
    this.lives = (this.lives ?? 1) - 1;
    this.bombs = [];
    if (this.lives <= 0) this.end();
  }
}
