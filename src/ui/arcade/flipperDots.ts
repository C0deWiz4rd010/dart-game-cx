import type { Flipper, FlipperNews } from '../../game/arcade/flipper';
import { CHAPTERS } from '../../game/arcade/flipper';
import { SCREEN_H, SCREEN_W, type Dot } from '../../game/flow/dotScreen';
import { GLYPH_H, GLYPH_W, glyphOf, letters, textWidth } from '../../game/flow/pixelFont';
import { flipperDe as t } from '../texts/flipper.de';

const C = {
  white: [255, 246, 224], gold: [255, 196, 48], amber: [255, 150, 30], pink: [255, 70, 150], red: [255, 50, 70], cyan: [60, 210, 255], blue: [60, 100, 255], mint: [70, 255, 170], violet: [170, 90, 255], dim: [96, 66, 20], grey: [120, 116, 140]
} as const satisfies Record<string, Dot>;
const RAINBOW: readonly Dot[] = [C.pink, C.amber, C.gold, C.mint, C.cyan, C.violet];
const LETTER_INK: readonly Dot[] = [C.pink, C.gold, C.cyan, C.mint, C.violet];
/** Ein Film malt höchstens so oft neu. */
const FRAME_MS = 40;

type Film = (dots: FlipperDots, ms: number, u: number, news: FlipperNews) => void;

const pointsOf = (news: FlipperNews): string => ('points' in news && news.points ? t.points(news.points) : '');

/** Komet mit Schweif, die Mitte liegt bei x, y. */
const comet = (d: FlipperDots, x: number, y: number, r: number, ms: number): void => {
  for (let i = 1; i < 34; i += 1) {
    const wide = Math.max(r - 1 - i / 9, 0);
    for (let k = -wide; k <= wide; k += 1) if ((i + Math.floor(ms / 40) + Math.round(k) * 3) % 4 !== 0 || i < 6) d.dot(x - r - i + 2, y + k + Math.sin(i / 5 + ms / 130) * 1.3, RAINBOW[Math.floor(Math.abs(k + wide) + i / 11) % 3]);
  }
  d.disc(x, y, r, C.gold);
  d.dot(x + 1, y - 2, [60, 20, 10]);
  d.dot(x + 4, y - 2, [60, 20, 10]);
  for (let k = 0; k < 4; k += 1) d.dot(x + 1 + k, y + 2 + (k === 1 || k === 2 ? 1 : 0), [120, 20, 30]);
};

const sparkle = (d: FlipperDots, x: number, y: number, age: number, ink: Dot): void => {
  const r = age / 45;
  if (r > 11) return;
  for (let i = 0; i < 10; i += 1) d.dot(x + Math.cos(i * 0.628) * r * 1.3, y + Math.sin(i * 0.628) * r + (r * r) / 40, r > 7 ? C.dim : ink);
};

const twoLines = (d: FlipperDots, title: string, sub: string, ink: Dot, x = SCREEN_W / 2): void => {
  const big = textWidth(title, 2) <= (SCREEN_W - 2) - Math.abs(x - SCREEN_W / 2) * 2;
  d.text(title, x, sub ? 1 : 6, ink, big ? 2 : 1);
  if (sub) d.text(sub, x, 18, C.white);
};

const FILMS: Partial<Record<FlipperNews['id'], Film>> = {
  komet: (d, ms, u) => {
    const x = -10 + u * 160;
    const word = letters(t.tell.komet);
    word.forEach((letter, i) => {
      const at = 24 + i * 13;
      if (at < x - 8) d.text(letter, at + 5, 3 + Math.sin(ms / 90 + i) * 2, LETTER_INK[i % 5], 2);
    });
    if (u > 0.6) d.text(t.toBase, SCREEN_W / 2, 19, Math.floor(ms / 200) % 2 ? C.white : C.gold);
    comet(d, x, 11, 6, ms);
  },
  orbit: (d, ms, _, news) => {
    d.disc(19, 13, 8, C.grey);
    d.disc(16, 11, 1.6, [80, 76, 100]);
    d.disc(22, 16, 1.2, [80, 76, 100]);
    const turn = ms / 170;
    for (let i = 0; i < 9; i += 1) {
      const a = turn - i * 0.14;
      if (Math.sin(a) > -0.35 || i > 20) d.dot(19 + Math.cos(a) * 17, 13 + Math.sin(a) * 6, i === 0 ? C.white : i < 4 ? C.cyan : C.blue);
    }
    twoLines(d, t.tell.orbit, pointsOf(news), C.cyan, 72);
  },
  ramp: (d, ms, u, news) => {
    for (let x = 0; x < SCREEN_W; x += 1) for (let k = 0; k < 4; k += 1) if (x < u * 260) d.dot(x, 13 + Math.sin(x / 13 + ms / 140) * 7 + k * 1.6 - 3, [RAINBOW[k][0] * 0.4, RAINBOW[k][1] * 0.4, RAINBOW[k][2] * 0.4]);
    twoLines(d, t.tell.ramp, pointsOf(news), C.pink);
  },
  jackpot: (d, ms, _, news) => {
    for (let r = (ms / 28) % 9; r < 70; r += 9) d.ring(56, 13, r, RAINBOW[Math.floor(r / 9 + ms / 250) % 6], 0.35);
    twoLines(d, t.tell.jackpot, pointsOf(news), Math.floor(ms / 90) % 2 ? C.gold : C.white);
  },
  chapter: (d, ms, u, news) => {
    if (!('chapter' in news)) return;
    const [title, goal] = t.chapters[CHAPTERS[news.chapter].id];
    // Erst startet die Rakete, dann steht da, was zu tun ist.
    if (u < 0.36) {
      const y = 26 - (ms / 40) * (ms / 900);
      for (let i = 0; i < 24; i += 1) d.dot((i * 37) % SCREEN_W, (i * 11 + ms / 25) % SCREEN_H, i % 3 ? C.dim : C.white);
      d.art(ROCKET, 52, y - 12, { w: C.white, r: C.red, c: C.cyan });
      for (let i = 0; i < 14; i += 1) d.dot(56 + (((i * 7 + Math.floor(ms / 40) * 3) % 7) - 3), y + 1 + (i % 9), i % 2 ? C.amber : C.gold);
      return;
    }
    d.text(title, SCREEN_W / 2, 4, C.gold);
    if (Math.floor(ms / 260) % 3 !== 0) d.text(goal, SCREEN_W / 2, 15, C.cyan);
  },
  done: (d, ms, _, news) => {
    for (let i = 0; i < 7; i += 1) sparkle(d, 10 + ((i * 41) % 96), 5 + ((i * 7) % 12), (ms + 800 - i * 210) % 1100, RAINBOW[i % 6]);
    twoLines(d, t.tell.done, pointsOf(news), C.mint);
  },
  saved: (d, ms, u) => {
    const [x, y] = [15 + Math.sin(ms / 220) * 3, -8 + u * 22];
    for (let k = -7; k <= 7; k += 1) for (let j = 0; j < 5; j += 1) if (Math.hypot(k / 7, (4 - j) / 4.5) <= 1) d.dot(x + k, y + j, (k + 9) % 5 < 2 ? C.white : C.red);
    for (const s of [-1, 1]) for (let j = 0; j < 5; j += 1) d.dot(x + s * (6 - j), y + 5 + j, C.grey);
    d.disc(x, y + 11, 2.6, C.gold);
    d.text(t.tell.saved, 70, 9, C.mint);
  },
  multi: (d, ms) => {
    for (let i = 0; i < 6; i += 1) d.disc(8 + i * 19, 20 - Math.abs(Math.sin(ms / 190 + i * 0.9)) * 15, 2.6, RAINBOW[i]);
    d.text(t.tell.multi, SCREEN_W / 2, 9, C.white);
  },
  extra: (d, ms) => {
    for (const x of [8, SCREEN_W - 9]) d.text('♥', x, 7 + Math.sin(ms / 100), C.red, 2);
    d.text(t.tell.extra, SCREEN_W / 2, 9, Math.floor(ms / 120) % 2 ? C.gold : C.white);
  },
  skill: (d, ms, _, news) => {
    sparkle(d, 20, 12, ms % 700, C.gold);
    sparkle(d, 92, 12, (ms + 350) % 700, C.cyan);
    d.text(t.tell.skill, SCREEN_W / 2, 3, C.gold);
    d.text(pointsOf(news), SCREEN_W / 2, 15, C.white);
  },
  tilt: (d, ms) => d.text(t.tell.tilt, SCREEN_W / 2 + Math.sin(ms / 24) * 4, 6 + Math.sin(ms / 31) * 2, C.red, 2),
  warn: (d, ms) => {
    if (Math.floor(ms / 110) % 2) d.text(t.tell.warn, SCREEN_W / 2, 6, C.amber, 2);
  },
  bonus: (d, _, u, news) => {
    if (news.id !== 'bonus') return;
    d.text(`${t.tell.bonus} ×${news.times}`, SCREEN_W / 2, 1, C.cyan);
    d.number(Math.round((news.points * Math.min(u * 1.6, 1)) / 10) * 10, 10, C.gold);
  },
  drain: (d, _, u) => {
    d.disc(18, Math.min(-4 + u * 44, 40), 3.4, C.white);
    for (let k = -8; k <= 8; k += 1) d.dot(18 + k, 24 + (Math.abs(k) < 6 ? 1 : 0), C.violet);
    d.text(t.tell.drain, 70, 9, C.pink);
  }
};
const FILM_MS: Partial<Record<FlipperNews['id'], number>> = { chapter: 3000, komet: 2400, done: 2400, jackpot: 1800, bonus: 1500, drain: 900, tilt: 2600, warn: 700, extra: 1900, saved: 1500, multi: 1500, skill: 1300, orbit: 1300, ramp: 1300 };
/** Wichtiges verdrängt Kleinkram, Kleinkram nie Wichtiges. */
const RANK: Partial<Record<FlipperNews['id'], number>> = { target: 1, hole: 1, gates: 2, orbit: 3, ramp: 3, search: 1, warn: 5, skill: 4, saved: 5, komet: 6, failed: 6, drain: 7, multi: 6, bonus: 7, extra: 7, chapter: 8, done: 8, jackpot: 8, tilt: 9 };

const ROCKET = ['...rr...', '..rrrr..', '..wwww..', '.wwccww.', '.wwccww.', '.wwwwww.', '.wwwwww.', 'rwwwwwwr', 'rrwwwwrr', 'r.wwww.r'] as const;

/** Leuchtpunkt-Anzeige des Flippers. Sie zeigt die Punkte und erzählt in kleinen Filmen, was auf dem Tisch passiert. */
export class FlipperDots {
  readonly pixels = new Uint8Array(SCREEN_W * SCREEN_H * 4);
  version = 0;
  calm = false;
  /** Kleine Treffer stehen nur in der oberen Zeile, die Punkte bleiben zu sehen. */
  private ticker: { text: string; age: number } | null = null;
  private queue: FlipperNews[] = [];
  private now: { news: FlipperNews; age: number } | null = null;
  private ms = 0;
  private shown = 0;
  private step = -1;

  tell(news: FlipperNews): void {
    const rank = RANK[news.id] ?? 0;
    if (rank === 0) return;
    if (rank < 3) {
      this.ticker = { text: `${t.tell[news.id as keyof typeof t.tell]} ${pointsOf(news)}`.trim(), age: 0 };
      return;
    }
    const current = this.now ? (RANK[this.now.news.id] ?? 0) : 0;
    // Kleine Meldungen ersetzen einander sofort, große kommen der Reihe nach dran.
    if (rank < 5) {
      if (current <= rank) this.now = { news, age: 0 };
      return;
    }
    if (current < 5) this.now = { news, age: 0 };
    else if (this.queue.length < 3) this.queue.push(news);
  }

  clear(): void {
    this.queue = [];
    this.now = null;
    this.shown = 0;
  }

  update(dtMs: number, game: Flipper, isPlaying: boolean): void {
    this.ms += dtMs;
    if (this.now && (this.now.age += dtMs) > (FILM_MS[this.now.news.id] ?? 900)) {
      const next = this.queue.shift();
      this.now = next ? { news: next, age: 0 } : null;
    }
    if (this.ticker && (this.ticker.age += dtMs) > 1100) this.ticker = null;
    // Die Punkte zählen sichtbar hoch.
    this.shown = this.shown > game.score ? game.score : Math.min(game.score, this.shown + Math.max((game.score - this.shown) * Math.min(dtMs / 180, 1), 10));
    const step = Math.floor(this.ms / FRAME_MS);
    if (step === this.step) return;
    this.step = step;
    this.version += 1;
    this.pixels.fill(0);
    if (!isPlaying) return this.attract();
    if (!this.now) return this.page(game);
    const { news, age } = this.now;
    const long = FILM_MS[news.id] ?? 900;
    const film = FILMS[news.id];
    if (film && !(this.calm && (news.id === 'jackpot' || news.id === 'tilt'))) return film(this, this.calm ? long * 0.7 : age, this.calm ? 0.7 : age / long, news);
    const text = t.tell[news.id as keyof typeof t.tell];
    if (text) twoLines(this, text, pointsOf(news), C.gold);
  }

  private attract(): void {
    const lap = 5200;
    const u = (this.ms % lap) / lap;
    const slogan = t.attract[Math.floor(this.ms / lap) % t.attract.length];
    if (this.calm) return this.text(slogan, SCREEN_W / 2, 9, C.gold);
    for (let i = 0; i < 20; i += 1) this.dot((i * 53 - this.ms / (60 + (i % 3) * 40)) % SCREEN_W, (i * 7) % SCREEN_H, i % 4 ? C.dim : C.white);
    const x = -14 + u * 1.9 * (SCREEN_W + 60);
    letters(slogan).forEach((letter, i) => {
      const at = SCREEN_W / 2 - textWidth(slogan) / 2 + i * (GLYPH_W + 1) + 2;
      if (at < x - 10) this.text(letter, at, 9 + Math.sin(this.ms / 160 + i / 2), RAINBOW[i % 6]);
    });
    if (x < SCREEN_W + 50) comet(this, x, 12, 6, this.ms);
  }

  /** Dauerbild: oben Auftrag und Kugel, darunter groß die Punkte, ganz unten die Uhr. */
  private page(game: Flipper): void {
    const waiting = game.balls.some(({ on }) => on === 'bahn') && game.skillGate !== null;
    if (waiting && Math.floor(this.ms / 700) % 2) this.text(t.pull, 0, 0, C.amber, 1, 'left');
    else if (this.ticker) this.text(this.ticker.text, 0, 0, C.pink, 1, 'left');
    else if (game.need) {
      this.text(`${t.need[game.need]} ${game.left}`, 0, 0, C.cyan, 1, 'left');
      this.text(String(game.secondsLeft), SCREEN_W - 1, 0, game.secondsLeft <= 5 ? C.red : C.white, 1, 'right');
    } else if (game.isReady) this.text(t.toBase, 0, 0, Math.floor(this.ms / 350) % 2 ? C.mint : C.white, 1, 'left');
    else letters('KOMET').forEach((letter, i) => this.text(letter, i * 8, 0, game.letters[i] ? LETTER_INK[i] : C.dim, 1, 'left'));
    if (!game.need && !this.ticker) {
      const lives = game.lives ?? 0;
      for (let i = 0; i < lives; i += 1) this.disc(SCREEN_W - 4 - i * 7, 3, 2, i === lives - 1 && Math.floor(this.ms / 500) % 2 ? C.dim : C.white);
    }
    this.number(Math.round(this.shown / 10) * 10, 9, C.gold);
    const { chapter } = game;
    if (chapter >= 0) for (let x = 0; x < (SCREEN_W * game.clock) / (CHAPTERS[chapter].seconds * 60); x += 1) this.dot(x, SCREEN_H - 1, game.secondsLeft <= 8 ? C.red : C.cyan);
    else if (game.times > 1) for (let i = 0; i < game.times; i += 1) for (let k = 0; k < 6; k += 1) this.dot(i * 9 + k, SCREEN_H - 1, C.violet);
  }

  // --- Malen ---

  dot(x: number, y: number, [r, g, b]: readonly number[] | Dot): void {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i < 0 || j < 0 || i >= SCREEN_W || j >= SCREEN_H) return;
    const at = (j * SCREEN_W + i) * 4;
    this.pixels[at] = r;
    this.pixels[at + 1] = g;
    this.pixels[at + 2] = b;
    this.pixels[at + 3] = 255;
  }

  disc(x: number, y: number, r: number, ink: readonly number[]): void {
    for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) if (i * i + j * j <= r * r + 0.6) this.dot(x + i, y + j, ink);
  }

  ring(x: number, y: number, r: number, ink: Dot, power = 1): void {
    const count = Math.ceil(r * 6);
    for (let i = 0; i < count; i += 1) this.dot(x + Math.cos((i / count) * 6.283) * r * 1.25, y + Math.sin((i / count) * 6.283) * r, ink.map((n) => n * power));
  }

  art(rows: readonly string[], x: number, y: number, inks: Record<string, Dot>): void {
    rows.forEach((row, j) => [...row].forEach((cell, i) => {
      if (inks[cell]) this.dot(x + i, y + j, inks[cell]);
    }));
  }

  text(text: string, x: number, y: number, ink: Dot, size = 1, align: 'left' | 'center' | 'right' = 'center'): void {
    let left = align === 'left' ? x : align === 'right' ? x - textWidth(text, size) + 1 : x - Math.floor(textWidth(text, size) / 2);
    for (const letter of letters(text)) {
      glyphOf(letter).forEach((row, j) => row.forEach((on, i) => {
        if (on) for (let k = 0; k < size * size; k += 1) this.dot(left + i * size + (k % size), y + j * size + Math.floor(k / size), ink);
      }));
      left += (GLYPH_W + 1) * size;
    }
  }

  /** Große Zahl in der Mitte. Die Tausenderpunkte brauchen wenig Platz, so passen auch Millionen. */
  number(value: number, y: number, ink: Dot): void {
    const text = t.points(value);
    let x = Math.round((SCREEN_W - [...text].reduce((sum, c) => sum + (c === '.' ? 4 : 12), -2)) / 2);
    for (const c of text) {
      if (c === '.') {
        for (let k = 0; k < 4; k += 1) this.dot(x + (k % 2), y + GLYPH_H * 2 - 2 + (k >> 1), ink);
        x += 4;
      } else {
        this.text(c, x, y, ink, 2, 'left');
        x += 12;
      }
    }
  }
}
