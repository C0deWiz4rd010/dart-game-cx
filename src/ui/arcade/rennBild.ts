import type { Rennen, RennNews } from '../../game/arcade/rennen';
import { KMH, TOP, TURBO_TOP } from '../../game/arcade/rennen';
import { CANS, FINISH, HALF_M, PIECE, ROADSIDE, SCENES, STAGE, TRACK, heightAt, type PostKind, type Scene } from '../../game/arcade/rennStrecke';
import { SHOTS, type CellId } from '../../game/arcade/rennBogen';
import { rennenDe as t } from '../texts/rennen.de';
import type { Ink, Pen } from './pen';

/** Die Kamera hängt hoch hinter dem Wagen. Bei `FOCUS` Metern ist ein Meter 24 Punkte breit. */
const FOCUS = 12;
const PER_M = 24;
const EYE_M = 4.4;
/** So viele Straßenstücke sieht man. */
const SEEN = 46;
/** Seitlicher Versatz je Stück und Krümmung in Metern. */
const BEND = 0.035;

type Tones = readonly [string, string];
interface Mood {
  sky: readonly string[];
  /** Boden links und rechts. */
  left: Tones;
  right: Tones;
  road: Tones;
  edge: Tones;
  line: string;
  far: CellId;
}
const MOODS: Record<Scene, Mood> = {
  stadt: { sky: ['#0b0a2a', '#241257', '#5a1f86', '#c4378c', '#ff8a5c'], left: ['#1c1746', '#221b54'], right: ['#1c1746', '#221b54'], road: ['#343263', '#3a386d'], edge: ['#ff4fa3', '#f4f0ff'], line: '#ffe14d', far: 'fernStadt' },
  hafen: { sky: ['#081634', '#0f2f63', '#1f5c94', '#58a7bd', '#ffe0a0'], left: ['#14508c', '#195a9a'], right: ['#5b5673', '#645f7e'], road: ['#4a4f6e', '#51577a'], edge: ['#ffb02e', '#26304f'], line: '#f4f7ff', far: 'fernHafen' },
  berge: { sky: ['#2b3f9c', '#5a6fd0', '#a98ae0', '#ffb3b8', '#ffe6b0'], left: ['#dbe8fb', '#cddcf6'], right: ['#dbe8fb', '#cddcf6'], road: ['#5c6180', '#656a8b'], edge: ['#e23a4e', '#ffffff'], line: '#ffffff', far: 'fernBerge' }
};
const CAR_CELLS: Record<string, readonly CellId[]> = { kugel: ['kugel', 'kugel2'], taxi: ['taxi'], bulli: ['bulli', 'bulli2'], laster: ['laster'], sport: ['sport'] };
/** Bis hierhin wechselt der Himmel von einer Gegend zur nächsten. */
const FADE_M = 160;

interface Spot {
  x: number;
  y: number;
  /** Punkte je Meter. */
  s: number;
  /** Tiefer als hier verdeckt eine Kuppe das Bild. */
  clip: number;
}
interface Word {
  text: string;
  ink: Ink | string;
  size: number;
  at: number;
}

/** Zeichnet das Rennen Stück für Stück von vorn nach hinten, die Bilder danach von hinten nach vorn. */
export class RennBild {
  calm = false;
  private words: Word[] = [];
  private shake = 0;
  private lean = 0;
  private hop = 0;
  private slide = 0;
  private shown = 0;
  private clock = 0;

  constructor(private readonly sheet: HTMLImageElement) {}

  begin(): void {
    this.words = [];
    this.shown = 0;
  }

  tell(news: RennNews): void {
    const say = (text: string, ink: Ink | string, size = 1): void => {
      this.words = [...this.words.filter((word) => word.size !== size || this.clock - word.at < 350), { text, ink, size, at: this.clock }].slice(-3);
    };
    if (news.id === 'near') say(t.near(news.combo, news.points), 'c');
    else if (news.id === 'mark') {
      say(t.time(news.seconds), 'n', 2);
      if (news.isNew) say(t.scenes[news.scene], 'y');
    } else if (news.id === 'can') say(t.can, 'p');
    else if (news.id === 'finish') say(t.finish, 'y', 2);
    else if (news.id === 'out') say(t.out, 'r', 2);
    else if (news.id === 'crash' || news.id === 'bump') {
      say(news.id === 'crash' ? t.crash : t.bump, 'o');
      this.shake = this.calm ? 0 : news.id === 'crash' ? 7 : 4;
    }
  }

  private put(pen: Pen, id: CellId, spot: Spot, x: number, { flip = false, size = 1, up = 0 } = {}): void {
    const cell = SHOTS[id];
    const scale = ((spot.s * cell.metres) / cell.w) * size;
    const [w, h] = [Math.max(Math.round(cell.w * scale), 1), Math.max(Math.round(cell.h * scale), 1)];
    const [left, top] = [Math.round(x - w / 2), Math.round(spot.y - h + scale - up)];
    if (left > pen.w || left + w < 0 || top >= spot.clip) return;
    // Was hinter der Kuppe steckt, wird unten abgeschnitten.
    const seen = Math.min(h, Math.floor(spot.clip - top));
    const { ink } = pen;
    if (flip) {
      ink.save();
      ink.translate(left * 2 + w, 0);
      ink.scale(-1, 1);
    }
    ink.drawImage(this.sheet, cell.x, cell.y, cell.w, (cell.h * seen) / h, left, top, w, seen);
    if (flip) ink.restore();
  }

  private sky(pen: Pen, game: Rennen, horizon: number): void {
    const index = Math.min(Math.floor(game.at / (STAGE * 2)), 2);
    const into = (game.at % (STAGE * 2)) - (STAGE * 2 - FADE_M);
    const paint = (scene: Scene): void => {
      const mood = MOODS[scene];
      const back = pen.plate(`himmel ${scene} ${pen.w} ${pen.h}`, (one) => {
        one.dither([...mood.sky], (_, y) => y / one.h);
        if (scene === 'berge') return;
        for (let i = 0; i < 46; i += 1) one.rect((i * 71.3) % one.w, (i * i * 7.7) % (one.h * 0.55), 1, 1, i % 4 ? 'rgba(255,255,255,0.5)' : 'w');
        if (scene === 'stadt') {
          // Untergehende Sonne in Streifen
          one.disc(one.w * 0.5, one.h * 0.86, 34, 34, '#ffcf5a');
          for (let i = 0; i < 6; i += 1) one.rect(one.w * 0.5 - 36, one.h * 0.7 + i * 7, 72, 1 + i * 0.6, '#c4378c');
        } else {
          one.disc(one.w * 0.3, one.h * 0.3, 11, 11, 'u');
          one.disc(one.w * 0.3 + 4, one.h * 0.3 - 2, 10, 10, '#0f2f63');
        }
      }, pen.w, Math.round(pen.h * 0.7));
      pen.ink.drawImage(back, 0, horizon - back.height + 4);
      const far = SHOTS[mood.far];
      const off = -(((this.slide % far.w) + far.w) % far.w);
      for (let x = off; x < pen.w; x += far.w) pen.ink.drawImage(this.sheet, far.x, far.y, far.w, far.h, Math.round(x), Math.round(horizon - far.h + 5), far.w, far.h);
    };
    pen.rect(0, 0, pen.w, pen.h, MOODS[SCENES[index]].sky[0]);
    paint(SCENES[index]);
    if (into <= 0 || index === 2) return;
    pen.ink.globalAlpha = Math.min(into / FADE_M, 1);
    paint(SCENES[index + 1]);
    pen.ink.globalAlpha = 1;
  }

  private road(pen: Pen, game: Rennen, ground: number): { spots: Spot[]; first: number } {
    const first = Math.floor(game.at / PIECE) - 1;
    const base = heightAt(game.at);
    const spots: Spot[] = [];
    let clip = pen.h;
    let [bend, turn] = [0, 0];
    const part = (game.at / PIECE) % 1;
    const eye = this.lean;
    for (let i = 0; i <= SEEN; i += 1) {
      const n = Math.max(first + i, 0);
      const z = Math.max((first + i) * PIECE - game.at + FOCUS, 1.2);
      const s = (PER_M * FOCUS) / z;
      // Hinter und unter dem Wagen ist die Straße gerade, davor biegt sie sich.
      if (i > 1) {
        turn += (TRACK[Math.min(n, TRACK.length - 1)].curve * BEND) * (i === 2 ? 1 - part : 1);
        bend += turn;
      }
      const x = pen.w / 2 + (bend - eye * HALF_M) * s;
      const y = ground - EYE_M * PER_M + (EYE_M - (heightAt(Math.max((first + i) * PIECE, 0)) - base)) * s;
      spots.push({ x, y, s, clip });
      const back = spots[i - 1];
      if (!back || y >= clip) continue;
      this.piece(pen, n - 1, back, spots[i], Math.min(clip, Math.round(back.y)));
      clip = Math.max(Math.round(y), 0);
      spots[i].clip = clip;
    }
    return { spots, first };
  }

  private piece(pen: Pen, n: number, near: Spot, far: Spot, bottom: number): void {
    const track = TRACK[Math.min(Math.max(n, 0), TRACK.length - 1)];
    const mood = MOODS[track.scene];
    const tone = (Math.floor((n + 2) / 2) % 2) as 0 | 1;
    const top = Math.max(Math.round(far.y), 0);
    const mark = n * PIECE;
    const isGrid = mark % STAGE < PIECE && mark > 0;
    for (let y = top; y < bottom; y += 1) {
      const u = (y + 0.5 - near.y) / Math.min(far.y - near.y, -0.001);
      const x = near.x + (far.x - near.x) * u;
      const s = near.s + (far.s - near.s) * u;
      const half = HALF_M * s;
      pen.rect(0, y, x, 1, mood.left[tone]);
      pen.rect(x, y, pen.w - x, 1, mood.right[tone]);
      if (track.scene === 'hafen') this.water(pen, y, x - half * 1.55, s);
      pen.rect(x - half * 1.1, y, half * 2.2, 1, mood.edge[tone]);
      pen.rect(x - half, y, half * 2, 1, mood.road[tone]);
      if (isGrid) {
        for (let k = 0; k < 12; k += 1) if ((k + Math.floor(u * 3)) % 2) pen.rect(x - half + (k * half) / 6, y, half / 6 + 1, 1, 'w');
        continue;
      }
      pen.rect(x - half * 0.95, y, Math.max(half * 0.02, 1), 1, 'rgba(255,255,255,0.55)');
      pen.rect(x + half * 0.93, y, Math.max(half * 0.02, 1), 1, 'rgba(255,255,255,0.55)');
      if (n % 4 < 2) for (const lane of [-0.33, 0.33]) pen.rect(x + lane * half - s * 0.09, y, Math.max(s * 0.18, 1), 1, mood.line);
    }
  }

  /** Links vom Hafen liegt das Wasser und glitzert. */
  private water(pen: Pen, y: number, shore: number, s: number): void {
    if (shore <= 0) return;
    pen.rect(shore - Math.max(s * 0.35, 1), y, Math.max(s * 0.35, 1), 1, '#c9a46a');
    const wave = this.calm ? 0 : this.clock * 0.004;
    for (let k = 0; k < 3; k += 1) {
      const at = ((y * 37 + k * 91) % 97) / 97;
      if (Math.sin(wave + y * 1.7 + k * 2.1) > 0.35) pen.rect(at * shore, y, Math.max(s * 0.5, 2), 1, k ? '#3f8fce' : '#a8e4ff');
    }
  }

  paint(pen: Pen, game: Rennen, dtMs: number, name: string, isPlaying: boolean): void {
    this.clock += dtMs;
    const dt = Math.min(dtMs, 60) / 1000;
    const here = TRACK[Math.min(Math.floor(game.at / PIECE), TRACK.length - 1)];
    // Die Kamera schwenkt mit, aber nicht ganz: So sieht man, wohin man fährt.
    const wide = Math.min(Math.max(1 - (pen.w / 2 - 42) / (PER_M * HALF_M * 1.06), 0.25), 0.7);
    // Neben der Straße bleibt sie ganz bei ihm, sonst führe er aus dem Bild.
    const kept = Math.min(Math.max(game.x, -1.06), 1.06);
    this.lean = kept * wide + game.x - kept;
    this.slide += here.curve * (game.speed / TOP) * dt * 26;
    this.shake *= 0.9 ** (dt * 60);
    this.hop = game.spin > 0 && game.isCrash ? Math.abs(Math.sin(game.spin * 7)) * game.spin * 14 : 0;
    const tremble = this.calm ? 0 : this.shake > 0.4 ? Math.sin(this.clock * 0.09) * this.shake : game.isTurbo ? Math.sin(this.clock * 0.07) * 0.9 : 0;
    const ground = pen.h - Math.round(pen.h * 0.13) + Math.round(tremble);
    const horizon = ground - EYE_M * PER_M + Math.round(Math.min(Math.max((heightAt(game.at + 60) - heightAt(game.at)) * -1.2, -12), 12));
    this.sky(pen, game, horizon);
    const { spots, first } = this.road(pen, game, ground);
    this.things(pen, game, spots, first, name, isPlaying);
    this.dash(pen, game, isPlaying);
  }

  /** Stelle auf der Straße, zwischen den Stücken weich. */
  private spot(spots: Spot[], first: number, at: number): Spot | null {
    const u = at / PIECE - first;
    const i = Math.floor(u);
    if (i < 0 || i + 1 >= spots.length) return null;
    const [a, b] = [spots[i], spots[i + 1]];
    const s = 1 / (1 / a.s + (1 / b.s - 1 / a.s) * (u - i));
    const k = Math.abs(b.s - a.s) < 1e-6 ? 0 : (s - a.s) / (b.s - a.s);
    return { s, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, clip: i === 0 ? 1e4 : a.clip };
  }

  private things(pen: Pen, game: Rennen, spots: Spot[], first: number, name: string, isPlaying: boolean): void {
    const queue: { at: number; draw(): void }[] = [];
    const add = (at: number, draw: (spot: Spot) => void): void => {
      const spot = at > game.at - 9 ? this.spot(spots, first, at) : null;
      if (spot && spot.s > 1.35) queue.push({ at, draw: () => draw(spot) });
    };
    for (const { at, x, kind } of ROADSIDE) {
      if (at < game.at - 9 || at > game.at + SEEN * PIECE) continue;
      add(at, (spot) => this.put(pen, kind satisfies PostKind, spot, spot.x + x * HALF_M * spot.s, { flip: x > 0 }));
    }
    for (let mark = STAGE; mark <= FINISH; mark += STAGE) {
      add(mark, (spot) => {
        this.put(pen, 'tor', spot, spot.x);
        if (spot.s < 5) return;
        const size = Math.max(Math.floor(spot.s / 9), 1);
        pen.text(mark === FINISH ? t.goal : t.mark, spot.x, spot.y - 5.95 * spot.s - 3.5 * size, 'y', { size, align: 'center' });
      });
    }
    CANS.forEach((can, i) => {
      if (game.isTaken(i)) return;
      add(can.at, (spot) => {
        pen.disc(spot.x + can.x * HALF_M * spot.s, spot.y, spot.s * 0.7, spot.s * 0.16, 'rgba(0,0,0,0.35)');
        this.put(pen, 'kanister', spot, spot.x + can.x * HALF_M * spot.s, { size: 1.15, up: spot.s * (0.25 + (this.calm ? 0 : Math.sin(this.clock * 0.006 + i) * 0.12)) });
      });
    });
    for (const car of game.rovers) {
      add(car.at, (spot) => {
        const x = spot.x + car.x * HALF_M * spot.s;
        const cells = CAR_CELLS[car.kind];
        const cell = cells[car.key % cells.length];
        const wide = SHOTS[cell].metres * 0.45 * spot.s;
        pen.rect(x - wide, spot.y - 1, wide * 2, Math.max(spot.s * 0.14, 1), 'rgba(6,4,24,0.45)');
        this.put(pen, cell, spot, x);
        // Wer gleich die Spur wechselt, blinkt vorher.
        if (car.shift && Math.abs(car.x) !== 0 !== (car.shift.to !== 1) && Math.floor(this.clock / 180) % 2 === 0 && car.at - game.at < car.shift.near + 60) pen.disc(x + Math.sign(car.shift.to - car.lane) * wide * 0.86, spot.y - spot.s * 0.7, Math.max(spot.s * 0.11, 1), Math.max(spot.s * 0.09, 1), 'o');
      });
    }
    const ghost = isPlaying ? game.rival : null;
    if (ghost && Math.abs(ghost.at - game.at) > 1) add(ghost.at, (spot) => {
      const x = spot.x + ghost.x * HALF_M * spot.s;
      pen.ink.globalAlpha = 0.5;
      this.put(pen, 'own0', spot, x);
      pen.ink.globalAlpha = 1;
      if (spot.s > 5) pen.text(name, x, spot.y - spot.s * 2.1 - 9, 'c', { align: 'center', shadow: true });
    });
    add(game.at + 0.01, (spot) => this.own(pen, game, spot));
    queue.sort((a, b) => b.at - a.at).forEach(({ draw }) => draw());
  }

  private own(pen: Pen, game: Rennen, spot: Spot): void {
    const x = spot.x + game.x * HALF_M * spot.s;
    const isOut = Math.abs(game.x) > 1.06 && game.speed > 6;
    const wild = game.isCrash && game.spin > 0;
    pen.rect(x - 26, spot.y - 2, 52, 4, 'rgba(6,4,24,0.5)');
    let [cell, flip]: [CellId, boolean] = ['own0', game.steer < 0];
    if (wild) {
      const angle = ((1.1 - game.spin) / 1.1) * 360;
      const turn = angle > 180 ? 360 - angle : angle;
      cell = turn < 12 ? 'own0' : turn < 36 ? 'own2' : turn < 70 ? 'own45' : turn < 112 ? 'own90' : turn < 158 ? 'own135' : 'own180';
      flip = angle > 180 !== game.spinWay < 0;
    } else {
      const push = Math.abs(game.steer) * Math.min(game.speed / 30, 1) + (game.spin > 0 ? 0.5 : 0);
      cell = push > 0.72 ? 'own2' : push > 0.22 ? 'own1' : 'own0';
    }
    const jolt = this.calm || game.speed < 5 ? 0 : isOut ? Math.floor(this.clock / 45) % 3 : Math.floor(this.clock / 90) % 9 === 0 ? 1 : 0;
    const up = this.hop + jolt;
    if (game.isTurbo) this.flames(pen, x, spot.y - up);
    this.put(pen, cell, spot, x, { flip, up });
    if (game.isDrafting && !wild) for (let i = 0; i < 6; i += 1) {
      const v = ((this.clock * 0.004 + i * 0.37) % 1) * 1.1;
      pen.rect(x + (i % 2 ? 1 : -1) * (20 + v * 14 + (i % 3) * 3), spot.y - 34 + v * 34, 1, 4 + v * 7, 'rgba(190,240,255,0.75)');
    }
    // Staub neben der Straße, Rauch nach dem Dreher und beim Bremsen in der Kurve
    if (isOut || wild) for (let i = 0; i < 9; i += 1) {
      const v = (this.clock * 0.003 + i * 0.111) % 1;
      pen.disc(x + (i % 2 ? 1 : -1) * (14 + v * 18), spot.y - v * 14, 2 + v * 5, 2 + v * 4, wild ? `rgba(225,225,240,${0.7 - v * 0.6})` : game.scene === 'berge' ? `rgba(255,255,255,${0.85 - v * 0.7})` : `rgba(150,130,170,${0.7 - v * 0.6})`);
    }
  }

  private flames(pen: Pen, x: number, y: number): void {
    const beat = Math.floor(this.clock / 50) % 3;
    for (const side of [-1, 1]) {
      const at = x + side * 10;
      pen.disc(at, y - 5, 4, 5 + beat, 'o');
      pen.disc(at, y - 5, 3, 3 + beat, 'y');
      pen.disc(at, y - 6, 1, 2, 'w');
      pen.disc(at, y + 2 + beat * 2, 1, 2, 'r');
    }
  }

  private dash(pen: Pen, game: Rennen, isPlaying: boolean): void {
    if (game.isTurbo && !this.calm) {
      // Streifen vom Rand zur Mitte
      for (let i = 0; i < 14; i += 1) {
        const v = (this.clock * 0.0035 + i * 0.29) % 1;
        const a = (i / 14) * Math.PI * 2;
        const [x, y] = [pen.w / 2 + Math.cos(a) * pen.w * (0.3 + v * 0.4), pen.h * 0.5 + Math.sin(a) * pen.h * (0.3 + v * 0.4)];
        pen.limb(x, y, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 0.4, 'rgba(255,255,255,0.55)');
      }
    }
    if (game.scene === 'berge' && !this.calm) for (let i = 0; i < 34; i += 1) {
      const v = (this.clock * (0.00022 + (i % 4) * 0.00007) + i * 0.137) % 1;
      pen.rect((i * 53.7 + this.clock * 0.012 * (i % 3)) % pen.w, v * pen.h, i % 5 ? 1 : 2, i % 5 ? 1 : 2, 'w');
    }
    if (!isPlaying) return;
    const { w } = pen;
    pen.rect(0, 0, w, 27, 'rgba(8,6,28,0.62)');
    // Zeit groß in der Mitte, knapp wird sie rot
    const seconds = Math.ceil(game.clock);
    const isLow = game.clock < 6 && !game.isDone;
    pen.text(String(seconds), w / 2, isLow && Math.floor(this.clock / 160) % 2 ? 3 : 4, isLow ? 'r' : 'y', { size: 2, align: 'center', shadow: true });
    this.shown = game.score < this.shown ? game.score : this.shown + (game.score - this.shown) * 0.25;
    if (game.score - this.shown < 1) this.shown = game.score;
    pen.text(t.points, 5, 3, 'p');
    pen.text(String(Math.round(this.shown)), 5, 13, 'w', { shadow: true });
    pen.text(t.speed, w - 5, 3, 'p', { align: 'right' });
    pen.text(String(Math.round(game.speed * KMH)), w - 5, 13, game.speed > TOP + 7 ? 'o' : 'w', { align: 'right', shadow: true });
    // Weg durch die drei Gegenden
    const long = w - 10;
    SCENES.forEach((_, i) => pen.rect(5 + (long * i) / 3, 24, long / 3 - 1, 2, (['p', 'c', 'w'] as const)[i]));
    const { rival } = game;
    if (rival) pen.rect(4 + (long * Math.min(rival.at / FINISH, 1)), 23, 2, 4, 'g');
    pen.rect(4 + long * Math.min(game.at / FINISH, 1), 22, 3, 6, 'y');
    // Turbo unten links
    const high = pen.h - 11;
    const isReady = game.turbo > 0.12;
    pen.rect(4, high - 1, 62, 8, 'k');
    pen.rect(5, high, 60, 6, 'G');
    pen.rect(5, high, Math.round(60 * game.turbo), 6, game.isTurbo ? 'y' : isReady ? 'o' : 'g');
    pen.rect(5, high, Math.round(60 * game.turbo), 2, 'rgba(255,255,255,0.45)');
    pen.text(t.turbo, 5, high - 10, isReady && Math.floor(this.clock / 300) % 2 ? 'y' : 'o', { shadow: true });
    if (game.isDrafting) this.say(pen, t.draft, pen.h * 0.4, 'c');
    if (game.speed > TURBO_TOP - 3) pen.text('!', w - 1, 13, 'r');
    this.words = this.words.filter(({ at, size }) => this.clock - at < (size > 1 ? 1900 : 1300));
    this.words.forEach((word, i) => this.say(pen, word.text, 34 + i * 17 - Math.min((this.clock - word.at) / 60, 3), word.ink, word.size));
    if (game.ready <= 0) return;
    // Startampel
    const lit = 3 - Math.max(Math.ceil((game.ready - 0.6) / 0.6), 0);
    pen.rect(w / 2 - 34, 44, 68, 24, 'k');
    pen.rect(w / 2 - 33, 45, 66, 22, 'G');
    for (let i = 0; i < 3; i += 1) pen.disc(w / 2 - 20 + i * 20, 56, 7, 7, i < lit ? (lit === 3 ? 'n' : 'r') : 'k');
    this.say(pen, t.ready, 74, 'w');
  }

  /** Mit dunklem Rand, damit es vor jedem Himmel lesbar bleibt. */
  private say(pen: Pen, text: string, y: number, ink: Ink | string, size = 1): void {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) pen.text(text, pen.w / 2 + dx, y + dy, 'k', { size, align: 'center' });
    pen.text(text, pen.w / 2, y, ink, { size, align: 'center' });
  }
}
