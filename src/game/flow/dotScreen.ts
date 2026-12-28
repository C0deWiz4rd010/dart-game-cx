import { FILMS, IDLE_FILMS, SCENES, SCREEN_H, SCREEN_W, type Dot, type FilmId, type SceneData, type SceneId, type Stage } from './dotScenes';
import { GLYPH_H, GLYPH_W, glyphOf, letters, textWidth } from './pixelFont';

export { SCREEN_H, SCREEN_W, type Dot, type SceneData, type SceneId };

export const DOT = {
  amber: [255, 176, 32],
  white: [255, 246, 224],
  dim: [122, 82, 20],
  red: [255, 61, 94],
  blue: [70, 160, 255],
  gold: [255, 200, 58],
  green: [70, 255, 150],
  pink: [255, 79, 158],
  mint: [70, 255, 180]
} as const satisfies Record<string, Dot>;
/** Reihenfolge wie auf den Tasten. */
export const SEAT_DOTS: readonly Dot[] = [DOT.red, DOT.blue, DOT.gold, DOT.green];
export const SEAT_DOTS_SAFE: readonly Dot[] = [[230, 92, 20], [52, 110, 255], [255, 236, 80], [255, 255, 255]];
/** Farbe eines Platzes auf der Anzeige. */
export const seatDot = (seat: number, colourblind: boolean): Dot => (colourblind ? SEAT_DOTS_SAFE : SEAT_DOTS)[seat % SEAT_DOTS.length];

/** Pit Pixel: Zeilen des Bilderbogens `board/pit.png`, je vier Bilder zu 24 × 24 Punkten. */
export const PIT_POSES = { ruhe: { row: 0, ms: 220 }, jubel: { row: 1, ms: 110 }, weint: { row: 2, ms: 180 }, schlaeft: { row: 3, ms: 420 }, zeigt: { row: 4, ms: 260 }, staunt: { row: 5, ms: 130 }, frech: { row: 6, ms: 240 } } as const;
export type PitPose = keyof typeof PIT_POSES;
export const PIT_SIZE = 24;

export interface ScorePage {
  name: string;
  score: string;
  seat: number;
  /** Die Darts der laufenden Aufnahme, höchstens drei. */
  darts: readonly string[];
  pit: PitPose;
  /** Wie weit es bis zum Ziel noch ist, 1 am Anfang, 0 im Ziel. */
  left?: number;
}

export interface Notice {
  text: string;
  pit: PitPose;
  colour: Dot;
  ms: number;
  /** Kleiner Film statt bloßer Schrift. Bei wenig Bewegung bleibt es bei der Schrift. */
  scene?: SceneId;
  extra?: SceneData['extra'];
  runners?: SceneData['runners'];
}

/** Bilderbogen als RGBA-Bytes. Fehlt er, bleibt die Anzeige ohne Pit. */
export interface Sheet {
  width: number;
  data: ArrayLike<number>;
}

/** Punkte je Sekunde beim Lauftext. */
const SCROLL = 34;
const PAGE_MS = 3200;
/** Ein Film malt höchstens so oft neu. */
const FRAME_MS = 40;
/** So lange darf jemand überlegen, bis Pit Unfug treibt, und so lange dauert der. */
const BORED_MS = 13000;
const FILM_MS = 5200;
/** So lange rollt die Punktzahl. */
const ROLL_MS = 520;
/** Auf schmalen Bildschirmen fehlt rechts ein kleines Stück der Anzeige. */
const RIGHT_GAP = 4;
const TEXT_X = PIT_SIZE + 3;

/** Weg eines Spruchs, bis der nächste anfängt. */
const wayOf = (text: string): number => SCREEN_W - TEXT_X + textWidth(text, 2) + 12;

/** Rechnet aus, welcher Punkt der Anzeige wie leuchtet. Neu gemalt wird nur, wenn sich etwas ändert. */
export class DotScreen {
  readonly pixels = new Uint8Array(SCREEN_W * SCREEN_H * 4);
  /** Zählt jedes neue Bild. */
  version = 0;
  calm = false;
  colourblind = false;
  sheet: Sheet | null = null;
  private page: ScorePage | null = null;
  private slogans: readonly string[] = [];
  private notice: (Notice & { age: number }) | null = null;
  private ms = 0;
  /** So lange ist nichts passiert. */
  private quietMs = 0;
  private film = 0;
  private roll: { from: number; to: number; age: number } | null = null;
  private drawn = '';
  private readonly stage: Stage = {
    dot: (x, y, colour) => this.dot(x, y, colour),
    pit: (pose, x, frame, y = 1) => this.sprite(pose, ((frame % 4) + 4) % 4, x, y)
  };

  /** Dauerbild. `null` zeigt den Leerlauf mit den Werbesprüchen. */
  show(page: ScorePage | null): void {
    const [from, to] = [Number(this.page?.score), Number(page?.score)];
    if (this.page && page && this.page.seat === page.seat && this.page.name === page.name) {
      // Wer dran ist, sieht seine Punkte herunterrollen.
      if (from !== to && Number.isFinite(from) && Number.isFinite(to)) this.roll = { from, to, age: 0 };
      if (this.page.score !== page.score || this.page.darts.length !== page.darts.length) this.quietMs = 0;
    } else {
      this.roll = null;
      this.quietMs = 0;
    }
    this.page = page;
  }

  advertise(slogans: readonly string[]): void {
    this.slogans = slogans;
  }

  /** Meldung, die sich kurz über das Dauerbild legt. */
  tell(notice: Notice): void {
    this.notice = { ...notice, age: 0 };
    this.quietMs = 0;
  }

  clearNotice(): void {
    this.notice = null;
  }

  /** Mit welchem Film es weitergeht, damit nicht jedes Spiel mit demselben anfängt. */
  shuffle(n: number): void {
    this.film = Math.abs(Math.floor(n)) % IDLE_FILMS.length;
  }

  /** `true`, wenn sich das Bild geändert hat. */
  update(dtMs: number): boolean {
    this.ms += dtMs;
    this.quietMs += dtMs;
    if (this.roll && (this.roll.age += dtMs) >= ROLL_MS) this.roll = null;
    if (this.notice && (this.notice.age += dtMs) >= this.notice.ms) this.notice = null;
    const { notice, page } = this;
    if (!this.calm && notice?.scene) {
      const step = Math.floor(notice.age / FRAME_MS);
      return this.redraw(`szene ${notice.scene} ${notice.text} ${notice.extra} ${step}`, () => SCENES[notice.scene as SceneId](this.stage, step * FRAME_MS, Math.min(notice.age / notice.ms, 1), notice));
    }
    const film = this.filmNow();
    if (film) return this.redraw(`film ${film.id} ${Math.floor(film.age / FRAME_MS)}`, () => FILMS[film.id](this.stage, film.age));
    // Zwischendurch macht Pit Faxen, sonst steht er nur herum.
    const silly = !this.calm && page && page.pit !== 'zeigt' && this.ms % 9000 < 1300;
    const pit = notice?.pit ?? (silly ? 'frech' : page?.pit) ?? 'schlaeft';
    const age = notice?.age ?? this.ms;
    const frame = this.calm ? 0 : Math.floor(age / PIT_POSES[pit].ms) % 4;
    const slogan = !notice && !page && this.slogans.length > 0 ? this.sloganAt() : null;
    const run = notice ? this.runOf(notice.text, notice.age, notice.ms) : (slogan?.x ?? 0);
    const score = page && !notice ? this.scoreOf(page) : '';
    const key = JSON.stringify([notice?.text, notice?.extra, notice?.colour, page, score, slogan?.text, run, pit, frame, this.sheet !== null]);
    return this.redraw(key, () => {
      if (notice) this.drawNotice(notice, run);
      else if (page) this.drawPage(page, score);
      else if (slogan) this.text(slogan.text, slogan.x, 6, DOT.amber, 2, TEXT_X);
      this.sprite(pit, frame);
    });
  }

  private redraw(key: string, draw: () => void): boolean {
    if (key === this.drawn) return false;
    this.drawn = key;
    this.version += 1;
    this.pixels.fill(0);
    draw();
    return true;
  }

  /** Im Leerlauf folgt auf jeden Durchlauf der Sprüche ein Film. Im Spiel nur, wenn jemand sehr lange überlegt. */
  private filmNow(): { id: FilmId; age: number } | null {
    if (this.calm || this.notice) return null;
    const wait = this.page ? BORED_MS : this.slogansMs();
    const lap = this.page ? this.quietMs : this.ms;
    const age = (lap % (wait + FILM_MS)) - wait;
    if (age < 0) return null;
    const id = IDLE_FILMS[(this.film + Math.floor(lap / (wait + FILM_MS))) % IDLE_FILMS.length];
    return { id, age };
  }

  private slogansMs(): number {
    return Math.max(4000, (this.slogans.reduce((sum, text) => sum + wayOf(text), 0) / SCROLL) * 1000);
  }

  private scoreOf({ score }: ScorePage): string {
    if (!this.roll || this.calm) return score;
    const u = this.roll.age / ROLL_MS;
    return String(Math.round(this.roll.to + (this.roll.from - this.roll.to) * (1 - u) ** 2));
  }

  private drawPage({ name, seat, darts, left }: ScorePage, score: string): void {
    const colour = seatDot(seat, this.colourblind);
    this.text(letters(name).slice(0, 8).join(''), TEXT_X, 1, colour);
    this.text(score, TEXT_X, 9, DOT.white, textWidth(score, 2) <= 50 ? 2 : 1);
    for (let i = 0; i < 3; i += 1) {
      const dart = darts[i];
      this.text(dart ?? '·', SCREEN_W - RIGHT_GAP - textWidth(dart ?? '·'), i * 8 + 1, dart ? DOT.amber : DOT.dim);
    }
    // Unten läuft der Weg zum Ziel ab wie eine Lunte.
    if (left === undefined) return;
    const room = SCREEN_W - RIGHT_GAP - TEXT_X;
    const lit = Math.ceil(room * Math.min(Math.max(left, 0), 1));
    for (let x = 0; x < room; x += 1) if (x < lit || x % 4 === 0) this.dot(TEXT_X + x, SCREEN_H - 1, x === lit - 1 ? DOT.white : x < lit ? colour : DOT.dim);
  }

  private drawNotice({ text: line, extra, scene, colour }: Notice, x: number): void {
    // Der Fahrplan braucht seine Felder auch ohne Film.
    const text = scene === 'weg' && extra ? extra : line;
    const big = textWidth(text, 2) <= SCREEN_W - TEXT_X || !this.calm;
    if (big) return this.text(text, x, 6, colour, 2, TEXT_X);
    // Ohne Lauftext bricht eine lange Meldung auf zwei Zeilen um.
    const words = text.split(' ');
    let first = '';
    while (words.length > 0 && textWidth(`${first} ${words[0]}`.trim()) <= SCREEN_W - TEXT_X) first = `${first} ${words.shift()}`.trim();
    this.text(first, TEXT_X, 4, colour);
    this.text(words.join(' '), TEXT_X, 15, colour);
  }

  /** Kurze Texte stehen mittig, lange laufen einmal durch. */
  private runOf(text: string, age: number, ms: number): number {
    const room = SCREEN_W - TEXT_X;
    const width = textWidth(text, 2);
    if (width <= room) return TEXT_X + Math.floor((room - width) / 2);
    if (this.calm) return TEXT_X;
    // Erst kurz lesen lassen, dann bis zum Ende schieben.
    const way = Math.min(1, Math.max(0, (age - 350) / Math.max(ms - 900, 1)));
    return TEXT_X - Math.round(way * (width - room));
  }

  private sloganAt(): { text: string; x: number } {
    const { slogans } = this;
    if (this.calm) {
      const fitting = slogans.filter((text) => textWidth(text, 2) <= SCREEN_W - TEXT_X);
      const pages = fitting.length > 0 ? fitting : slogans;
      return { text: pages[Math.floor(this.ms / PAGE_MS) % pages.length], x: TEXT_X };
    }
    const ways = slogans.map(wayOf);
    let at = ((this.ms % (this.slogansMs() + FILM_MS)) * SCROLL) / 1000;
    let i = 0;
    while (i < ways.length - 1 && at >= ways[i]) at -= ways[i++];
    return { text: slogans[i], x: Math.round(SCREEN_W - at) };
  }

  /** `from` ist der linke Rand, davor wird abgeschnitten. */
  private text(text: string, x: number, y: number, colour: Dot, size = 1, from = 0): void {
    letters(text).forEach((char, n) => {
      const left = x + n * (GLYPH_W + 1) * size;
      if (left >= SCREEN_W || left + GLYPH_W * size <= from) return;
      const glyph = glyphOf(char);
      for (let row = 0; row < GLYPH_H * size; row += 1)
        for (let col = 0; col < GLYPH_W * size; col += 1)
          if (left + col >= from && glyph[Math.floor(row / size)][Math.floor(col / size)]) this.dot(left + col, y + row, colour);
    });
  }

  private sprite(pose: PitPose, frame: number, left0 = 0, top0 = 1): void {
    const { sheet } = this;
    if (!sheet) return;
    const [left, top] = [frame * PIT_SIZE, PIT_POSES[pose].row * PIT_SIZE];
    for (let y = 0; y < PIT_SIZE; y += 1)
      for (let x = 0; x < PIT_SIZE; x += 1) {
        const at = ((top + y) * sheet.width + left + x) * 4;
        if (sheet.data[at + 3] > 127) this.dot(x + left0, y + top0, [sheet.data[at], sheet.data[at + 1], sheet.data[at + 2]]);
      }
  }

  private dot(x: number, y: number, colour: Dot): void {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return;
    this.pixels.set([...colour, 255], (y * SCREEN_W + x) * 4);
  }
}
