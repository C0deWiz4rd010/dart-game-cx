import type { Rng } from '../rules/rng';
import { Game, type Pad } from './core';

export const WELL_W = 9;
export const WELL_H = 17;
type Cell = readonly [x: number, y: number];
/** Eigene Steine aus zwei, drei und fünf Kästchen. Die großen sind sperrig, die kleinen retten einen. */
export const STONES: readonly (readonly Cell[])[] = [
  [[0, 0], [1, 0]],
  [[-1, 0], [0, 0], [1, 0]],
  [[0, 0], [1, 0], [0, 1]],
  [[-1, 0], [0, 0], [1, 0], [0, 1], [0, 2]],
  [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[-1, 1], [0, 1], [1, 1], [0, 0], [0, 2]]
];
/** So oft kommt jeder Stein im Beutel vor. */
const BAG = [0, 1, 1, 2, 2, 2, 3, 4, 5, 5, 6];
/** `kind` für die Farbe, `bull` für einen Stein mit Scheibe. */
export interface Block {
  kind: number;
  bull: boolean;
}
export interface Stone {
  kind: number;
  cells: Cell[];
  x: number;
  y: number;
  /** Welches Kästchen die Scheibe trägt, −1 ohne. */
  bull: number;
}
const LINE = [0, 100, 300, 600, 1000, 1500];
const FLASH = 24;
/** Der Dartwurf: Ein Zeiger wandert über die Leiste, die Mitte bringt am meisten. */
export const DART = { steps: 150, span: 46 };

/** „Blocksturz“: Reihen füllen, und wer eine Reihe mit Scheibe räumt, darf einen Dart auf die Bonusleiste werfen. */
export class Blocksturz extends Game {
  well: (Block | null)[][] = Array.from({ length: WELL_H }, () => Array<Block | null>(WELL_W).fill(null));
  stone: Stone;
  next: Stone;
  lines = 0;
  /** Reihen, die gerade aufleuchten, bevor sie verschwinden. */
  clearing: { rows: number[]; t: number; bulls: number } | null = null;
  dart: { t: number; bulls: number; at: number | null; factor: number } | null = null;
  private bag: number[] = [];
  private fall = 0;
  private slide = 0;

  constructor(private readonly rng: Rng, private readonly easy = false) {
    super();
    this.lives = null;
    this.stone = this.draw();
    this.next = this.draw();
  }

  private draw(): Stone {
    if (this.bag.length === 0) this.bag = [...BAG];
    const kind = this.bag.splice(Math.floor(this.rng.next() * this.bag.length), 1)[0];
    const cells = [...STONES[kind]];
    return { kind, cells, x: 4, y: 0, bull: this.rng.next() < 0.22 ? Math.floor(this.rng.next() * cells.length) : -1 };
  }

  fits(cells: readonly Cell[], x: number, y: number): boolean {
    return cells.every(([dx, dy]) => x + dx >= 0 && x + dx < WELL_W && y + dy < WELL_H && (y + dy < 0 || this.well[y + dy][x + dx] === null));
  }

  /** Wo der Stein landen würde. */
  get shadow(): number {
    const { stone } = this;
    let { y } = stone;
    while (this.fits(stone.cells, stone.x, y + 1)) y += 1;
    return y;
  }

  private get every(): number {
    return Math.max((this.easy ? 62 : 48) - this.level * 4, 5);
  }

  protected tick(pad: Pad): void {
    if (this.dart) return this.aim(pad);
    if (this.clearing) {
      this.clearing.t += 1;
      if (this.clearing.t >= FLASH) this.clear();
      return;
    }
    const { stone, tap } = this;
    this.slide = pad.x !== 0 ? this.slide + 1 : 0;
    // Beim Halten nach kurzer Pause weiterrutschen.
    if (tap.x || (pad.x && this.slide > 13 && this.slide % 4 === 0)) this.shift(pad.x);
    if (tap.a || tap.y === -1) this.turn();
    if (tap.b) {
      this.score += (this.shadow - stone.y) * 2;
      stone.y = this.shadow;
      return this.land();
    }
    this.fall += pad.y === 1 ? Math.max(this.every / 3, 1) : 1;
    if (this.fall < this.every) return;
    this.fall = 0;
    if (this.fits(stone.cells, stone.x, stone.y + 1)) stone.y += 1;
    else this.land();
  }

  private shift(dx: number): void {
    const { stone } = this;
    if (!this.fits(stone.cells, stone.x + dx, stone.y)) return;
    stone.x += dx;
    this.cue('step');
  }

  private turn(): void {
    const { stone } = this;
    const cells = stone.cells.map(([x, y]): Cell => [1 - y, x]);
    // An der Wand darf der Stein ein Kästchen zur Seite rücken.
    const dx = [0, -1, 1, -2, 2].find((by) => this.fits(cells, stone.x + by, stone.y));
    if (dx === undefined) return;
    stone.cells = cells;
    stone.x += dx;
    this.cue('turn');
  }

  private land(): void {
    const { stone } = this;
    if (stone.cells.some(([, dy]) => stone.y + dy < 0)) return this.end();
    stone.cells.forEach(([dx, dy], i) => (this.well[stone.y + dy][stone.x + dx] = { kind: stone.kind, bull: i === stone.bull }));
    this.cue('drop');
    this.score += stone.cells.length;
    const rows = this.well.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
    if (rows.length > 0) {
      this.clearing = { rows, t: 0, bulls: rows.reduce((sum, y) => sum + this.well[y].filter((block) => block?.bull).length, 0) };
      this.cue('line');
    } else this.follow();
  }

  private follow(): void {
    this.stone = this.next;
    this.next = this.draw();
    this.fall = 0;
    if (!this.fits(this.stone.cells, this.stone.x, this.stone.y)) this.end();
  }

  private clear(): void {
    const { rows, bulls } = this.clearing ?? { rows: [], bulls: 0 };
    this.well = [...rows.map(() => Array<Block | null>(WELL_W).fill(null)), ...this.well.filter((_, y) => !(rows as number[]).includes(y))];
    this.clearing = null;
    this.score += LINE[rows.length] * this.level;
    this.lines += rows.length;
    const level = 1 + Math.floor(this.lines / 8);
    if (level > this.level) this.cue('level');
    this.level = level;
    if (bulls > 0) {
      this.dart = { t: 0, bulls, at: null, factor: 0 };
      this.cue('warn');
    } else this.follow();
  }

  /** Stelle des Zeigers von −1 bis 1. */
  get pointer(): number {
    return this.dart ? (this.dart.at ?? Math.sin((this.dart.t / DART.span) * Math.PI)) : 0;
  }

  private aim({ point }: Pad): void {
    const { dart } = this;
    if (!dart) return;
    dart.t += 1;
    if (dart.at === null && (((this.tap.a || this.tap.b || point) && dart.t > 14) || dart.t >= DART.steps)) {
      dart.at = this.pointer;
      const off = Math.abs(dart.at);
      dart.factor = off < 0.09 ? 10 : off < 0.3 ? 5 : off < 0.62 ? 2 : 1;
      this.score += 50 * dart.bulls * dart.factor * this.level;
      dart.t = 0;
      this.cue(dart.factor >= 5 ? 'bonus' : 'pick');
    } else if (dart.at !== null && dart.t > 45) {
      this.dart = null;
      this.follow();
    }
  }
}
