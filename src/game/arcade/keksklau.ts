import type { Rng } from '../rules/rng';
import { Game, type Pad } from './core';

/** Linke Hälfte der Küche mit der Mittelspalte, rechts liegt sie gespiegelt. `.` Keks, `M` Milch, `S` Start der Geräte, `H` Mauseloch. */
const HALF = [
  '##########',
  '#M.......#',
  '#.##.###.#',
  '#.........',
  '#.##.#.###',
  '#....#...#',
  '####.###.#',
  '#....     ',
  '#.##.## ##',
  '#.##.   SS',
  '#....## ##',
  '####.     ',
  '#....#.###',
  '#.##.#...#',
  '#..#.###.#',
  '##.#......',
  '##.#.#.###',
  '#....#...#',
  '#.######.#',
  '#M.......H',
  '##########'
];
export const KITCHEN: readonly string[] = HALF.map((row) => row + [...row.slice(0, -1)].reverse().join(''));
export const COLS = KITCHEN[0].length;
export const ROWS = KITCHEN.length;
export const HOLE = { c: 9, r: 19 };
export const isWall = (c: number, r: number): boolean => (KITCHEN[r]?.[c] ?? '#') === '#';

export interface Dir {
  dc: -1 | 0 | 1;
  dr: -1 | 0 | 1;
}
const DIRS: readonly Dir[] = [{ dc: 0, dr: -1 }, { dc: -1, dr: 0 }, { dc: 0, dr: 1 }, { dc: 1, dr: 0 }];
const STAY: Dir = { dc: 0, dr: 0 };

/** Steht auf einem Feld und ist zum Teil `p` schon auf dem Weg zum nächsten. */
export interface Walker {
  c: number;
  r: number;
  dir: Dir;
  p: number;
}
export type GadgetKind = 'toaster' | 'mixer' | 'wecker' | 'sauger';
export interface Gadget extends Walker {
  kind: GadgetKind;
  /** Schritte, die das Gerät noch kurzgeschlossen ist. */
  dizzy: number;
  /** Der Wecker schläft und wacht im Wechsel. */
  asleep: boolean;
}

const KINDS: readonly GadgetKind[] = ['toaster', 'sauger', 'mixer', 'wecker'];
const MILK_S = 6;
const SACK = 12;
export const placeOf = ({ c, r, dir, p }: Walker): { x: number; y: number } => ({ x: c + dir.dc * p, y: r + dir.dr * p });
const same = (a: Dir, b: Dir): boolean => a.dc === b.dc && a.dr === b.dr;

/**
 * „Keksklau“: Eine Maus räumt nachts die Küche aus. Kekse zählen erst, wenn sie im Mauseloch sind, und ein voller Sack zählt viel mehr als viele kleine.
 * Dafür macht er langsam, und die Küchengeräte sind wach geworden.
 */
export class Keksklau extends Game {
  mouse: Walker = { ...HOLE, dir: STAY, p: 0 };
  /** Wohin die Maus schaut, auch im Stehen. */
  face: -1 | 1 = 1;
  gadgets: Gadget[] = [];
  cookies = new Set<number>();
  milk = new Set<number>();
  sack = 0;
  milkLeft = 0;
  safe = 120;
  /** Zuletzt Eingelagertes, für die Anzeige über dem Loch. */
  banked: { points: number; t: number } | null = null;
  private want: Dir = STAY;

  constructor(private readonly rng: Rng, private readonly easy = false) {
    super();
    this.lives = easy ? 5 : 3;
    this.stock();
    this.reset();
  }

  static readonly key = (c: number, r: number): number => r * COLS + c;

  private stock(): void {
    KITCHEN.forEach((row, r) => [...row].forEach((cell, c) => {
      if (cell === '.') this.cookies.add(Keksklau.key(c, r));
      if (cell === 'M') this.milk.add(Keksklau.key(c, r));
    }));
  }

  private reset(): void {
    this.mouse = { ...HOLE, dir: STAY, p: 0 };
    this.want = STAY;
    this.sack = 0;
    this.milkLeft = 0;
    this.safe = 120;
    const count = Math.min(this.level + (this.easy ? 0 : 1), KINDS.length);
    this.gadgets = KINDS.slice(0, count).map((kind, i) => ({ kind, c: 8 + (i % 3), r: 9, dir: STAY, p: 0, dizzy: 0, asleep: kind === 'wecker' }));
  }

  /** Felder je Schritt. */
  private get pace(): number {
    return (0.105 + Math.min(this.level * 0.002, 0.012)) * (1 - 0.022 * this.sack);
  }

  private paceOf({ kind, dizzy, asleep }: Gadget): number {
    if (dizzy > 0 || asleep) return 0;
    const base = 0.072 + Math.min(this.level * 0.004, 0.026) - (this.easy ? 0.014 : 0);
    return kind === 'wecker' ? base * 1.28 : kind === 'sauger' ? base * 0.85 : base;
  }

  protected tick(pad: Pad): void {
    this.steer(pad);
    this.walk(this.mouse, this.pace, () => this.arrive());
    const beat = Math.floor(this.time / 300) % 2 === 0;
    for (const gadget of this.gadgets) {
      if (gadget.kind === 'wecker') {
        if (gadget.asleep && !beat) this.cue('warn');
        gadget.asleep = beat;
      }
      gadget.dizzy = Math.max(gadget.dizzy - 1, 0);
      this.walk(gadget, this.paceOf(gadget), () => this.choose(gadget));
    }
    this.safe = Math.max(this.safe - 1, 0);
    this.milkLeft = Math.max(this.milkLeft - 1, 0);
    if (this.banked && (this.banked.t += 1) > 70) this.banked = null;
    this.meet();
  }

  private steer({ x, y, point }: Pad): void {
    const { mouse } = this;
    if (point) {
      const at = placeOf(mouse);
      const [dx, dy] = [point.x / 8 - at.x - 0.5, point.y / 8 - at.y - 0.5];
      if (Math.hypot(dx, dy) > 0.7) {
        const ways: Dir[] = Math.abs(dx) > Math.abs(dy) ? [{ dc: dx > 0 ? 1 : -1, dr: 0 }, { dc: 0, dr: dy > 0 ? 1 : -1 }] : [{ dc: 0, dr: dy > 0 ? 1 : -1 }, { dc: dx > 0 ? 1 : -1, dr: 0 }];
        this.want = ways.find(({ dc, dr }) => !isWall(mouse.c + dc, mouse.r + dr)) ?? ways[0];
      }
    } else if (this.tap.x) this.want = { dc: this.tap.x, dr: 0 };
    else if (this.tap.y) this.want = { dc: 0, dr: this.tap.y };
    else if (x && !y) this.want = { dc: x, dr: 0 };
    else if (y && !x) this.want = { dc: 0, dr: y };
    // Umdrehen geht sofort, abbiegen erst auf dem nächsten Feld.
    if (mouse.p > 0 && this.want.dc === -mouse.dir.dc && this.want.dr === -mouse.dir.dr) {
      Object.assign(mouse, { c: mouse.c + mouse.dir.dc, r: mouse.r + mouse.dir.dr, dir: this.want, p: 1 - mouse.p });
    }
    if (mouse.p === 0) this.turn();
    if (mouse.dir.dc) this.face = mouse.dir.dc;
  }

  private turn(): void {
    const { mouse, want } = this;
    if (!isWall(mouse.c + want.dc, mouse.r + want.dr)) mouse.dir = want;
    else if (isWall(mouse.c + mouse.dir.dc, mouse.r + mouse.dir.dr)) mouse.dir = STAY;
  }

  private walk(who: Walker, pace: number, onArrive: () => void): void {
    if (same(who.dir, STAY)) return onArrive();
    who.p += pace;
    if (who.p < 1) return;
    const rest = who.p - 1;
    who.c += who.dir.dc;
    who.r += who.dir.dr;
    who.p = 0;
    onArrive();
    if (!same(who.dir, STAY)) who.p = rest;
  }

  private arrive(): void {
    const { mouse } = this;
    this.turn();
    const key = Keksklau.key(mouse.c, mouse.r);
    if (this.sack < SACK && this.cookies.delete(key)) {
      this.sack += 1;
      this.score += 10;
      this.cue('step');
    }
    if (this.milk.delete(key)) {
      this.milkLeft = MILK_S * 60;
      this.score += 50;
      this.cue('pick');
    }
    if (mouse.c === HOLE.c && mouse.r === HOLE.r && this.sack > 0) this.bank();
  }

  private bank(): void {
    const points = this.sack * this.sack * 10;
    this.score += points;
    this.banked = { points, t: 0 };
    this.sack = 0;
    this.cue('bonus');
    if (this.cookies.size > 0) return;
    this.score += 1000 * this.level;
    this.level += 1;
    if (this.level % 3 === 0) this.lives = Math.min((this.lives ?? 0) + 1, 6);
    this.cue('level');
    this.stock();
    this.reset();
  }

  /** Jedes Gerät jagt auf seine Art: der Toaster hinterher, der Mixer schneidet ab, der Sauger bewacht das Loch, sobald sich ein Raub lohnt. */
  private targetOf(gadget: Gadget): { c: number; r: number } | null {
    const { mouse } = this;
    if (this.safe > 0) return null;
    if (gadget.kind === 'mixer') return { c: mouse.c + mouse.dir.dc * 4, r: mouse.r + mouse.dir.dr * 4 };
    if (gadget.kind === 'sauger') return this.sack >= 6 && this.rng.next() < 0.6 ? HOLE : null;
    return mouse;
  }

  private choose(gadget: Gadget): void {
    const back = { dc: -gadget.dir.dc, dr: -gadget.dir.dr };
    const open = DIRS.filter((dir) => !isWall(gadget.c + dir.dc, gadget.r + dir.dr));
    const ways = open.length > 1 ? open.filter((dir) => !same(dir, back as Dir)) : open;
    const goal = this.targetOf(gadget);
    const far = ({ dc, dr }: Dir): number => (goal ? Math.hypot(gadget.c + dc - goal.c, gadget.r + dr - goal.r) : this.rng.next());
    // Ab und zu irrt sich jeder. Sonst gäbe es kein Entkommen.
    const lost = goal && this.rng.next() < (this.easy ? 0.3 : 0.12);
    gadget.dir = ways.map((dir) => ({ dir, d: lost ? this.rng.next() : far(dir) })).sort((a, b) => a.d - b.d)[0].dir;
  }

  private meet(): void {
    const at = placeOf(this.mouse);
    for (const gadget of this.gadgets) {
      const other = placeOf(gadget);
      if (gadget.dizzy > 0 || gadget.asleep || Math.hypot(at.x - other.x, at.y - other.y) > 0.62) continue;
      if (this.milkLeft > 0) {
        gadget.dizzy = 300;
        this.score += 200;
        this.cue('boom');
      } else if (this.safe === 0) {
        this.cue('hurt');
        this.lives = (this.lives ?? 1) - 1;
        // Was im Sack war, liegt nachher wieder herum, sonst ließe sich die Küche nie leer räumen.
        if (this.sack > 0) this.spill();
        if (this.lives <= 0) return this.end();
        return this.reset();
      }
    }
  }

  private spill(): void {
    const free = KITCHEN.flatMap((row, r) => [...row].flatMap((cell, c) => (cell === '.' && !this.cookies.has(Keksklau.key(c, r)) ? [Keksklau.key(c, r)] : [])));
    for (let i = 0; i < this.sack && free.length > 0; i += 1) this.cookies.add(free.splice(Math.floor(this.rng.next() * free.length), 1)[0]);
  }
}
