import { GLYPH_H, GLYPH_W, glyphOf, letters, textWidth } from './pixelFont';

/** Punkte der Anzeige über der Scheibe. */
export const SCREEN_W = 112;
export const SCREEN_H = 26;

/** Farben als Bytes in sRGB. */
export type Dot = readonly [number, number, number];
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
const SEAT_DOTS: readonly Dot[] = [DOT.red, DOT.blue, DOT.gold, DOT.green];
const SEAT_DOTS_SAFE: readonly Dot[] = [[230, 92, 20], [52, 110, 255], [255, 236, 80], [255, 255, 255]];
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
}

export interface Notice {
  text: string;
  pit: PitPose;
  colour: Dot;
  ms: number;
}

/** Bilderbogen als RGBA-Bytes. Fehlt er, bleibt die Anzeige ohne Pit. */
export interface Sheet {
  width: number;
  data: ArrayLike<number>;
}

/** Punkte je Sekunde beim Lauftext. */
const SCROLL = 34;
const PAGE_MS = 3200;
/** Auf schmalen Bildschirmen fehlt rechts ein kleines Stück der Anzeige. */
const RIGHT_GAP = 4;
const TEXT_X = PIT_SIZE + 3;

/** Rechnet aus, welcher Punkt der Anzeige wie leuchtet. Neu gemalt wird nur, wenn sich etwas ändert. */
export class DotScreen {
  readonly pixels = new Uint8Array(SCREEN_W * SCREEN_H * 4);
  calm = false;
  colourblind = false;
  sheet: Sheet | null = null;
  private page: ScorePage | null = null;
  private slogans: readonly string[] = [];
  private notice: (Notice & { age: number }) | null = null;
  private ms = 0;
  private drawn = '';

  /** Dauerbild. `null` zeigt den Leerlauf mit den Werbesprüchen. */
  show(page: ScorePage | null): void {
    this.page = page;
  }

  advertise(slogans: readonly string[]): void {
    this.slogans = slogans;
  }

  /** Meldung, die sich kurz über das Dauerbild legt. */
  tell(notice: Notice): void {
    this.notice = { ...notice, age: 0 };
  }

  clearNotice(): void {
    this.notice = null;
  }

  /** `true`, wenn sich das Bild geändert hat. */
  update(dtMs: number): boolean {
    this.ms += dtMs;
    if (this.notice && (this.notice.age += dtMs) >= this.notice.ms) this.notice = null;
    const { notice, page } = this;
    const pit = notice?.pit ?? page?.pit ?? 'schlaeft';
    const age = notice?.age ?? this.ms;
    const frame = this.calm ? 0 : Math.floor(age / PIT_POSES[pit].ms) % 4;
    const slogan = !notice && !page && this.slogans.length > 0 ? this.sloganAt() : null;
    const run = notice ? this.runOf(notice.text, notice.age, notice.ms) : (slogan?.x ?? 0);
    const key = JSON.stringify([notice?.text, notice?.colour, page, slogan?.text, run, pit, frame, this.sheet !== null]);
    if (key === this.drawn) return false;
    this.drawn = key;
    this.pixels.fill(0);
    if (notice) this.drawNotice(notice, run);
    else if (page) this.drawPage(page);
    else if (slogan) this.text(slogan.text, slogan.x, 6, DOT.amber, 2, TEXT_X);
    this.sprite(pit, frame);
    return true;
  }

  private drawPage({ name, score, seat, darts }: ScorePage): void {
    const colour = seatDot(seat, this.colourblind);
    this.text(letters(name).slice(0, 8).join(''), TEXT_X, 0, colour);
    this.text(score, TEXT_X, 10, DOT.white, textWidth(score, 2) <= 50 ? 2 : 1);
    for (let i = 0; i < 3; i += 1) {
      const dart = darts[i];
      this.text(dart ?? '·', SCREEN_W - RIGHT_GAP - textWidth(dart ?? '·'), i * 9, dart ? DOT.amber : DOT.dim);
    }
  }

  private drawNotice({ text, colour }: Notice, x: number): void {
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
    const ways = slogans.map((text) => SCREEN_W - TEXT_X + textWidth(text, 2) + 12);
    let at = ((this.ms * SCROLL) / 1000) % ways.reduce((sum, way) => sum + way, 0);
    let i = 0;
    while (at >= ways[i]) at -= ways[i++];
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

  private sprite(pose: PitPose, frame: number): void {
    const { sheet } = this;
    if (!sheet) return;
    const [left, top] = [frame * PIT_SIZE, PIT_POSES[pose].row * PIT_SIZE];
    for (let y = 0; y < PIT_SIZE; y += 1)
      for (let x = 0; x < PIT_SIZE; x += 1) {
        const at = ((top + y) * sheet.width + left + x) * 4;
        if (sheet.data[at + 3] > 127) this.dot(x, y + 1, [sheet.data[at], sheet.data[at + 1], sheet.data[at + 2]]);
      }
  }

  private dot(x: number, y: number, colour: Dot): void {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return;
    this.pixels.set([...colour, 255], (y * SCREEN_W + x) * 4);
  }
}
