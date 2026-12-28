import { SEAT_DOTS, SEAT_DOTS_SAFE } from '../dotScreen';
import type { Dot } from '../dotScenes';
import { Beam, type FlixPose, type Ink } from './beam';
import { NIGHT_FILMS, UV, bat, playFilm, type FilmData, type TubeFilm } from './films';

/** Marke am Rand der Röhre. Der Rand ist der Zahlenring der Scheibe, `at` zählt ab oben. */
export interface RimMark {
  at: number;
  colour: Dot;
  text?: string;
  dim?: boolean;
}

export interface TubePage {
  name: string;
  score: string;
  seat: number;
  darts: readonly string[];
  pose: FlixPose;
  /** Kleine Zeile unter der Punktzahl. */
  note: string;
  round: { at: number; of: number } | null;
  rim: readonly RimMark[];
  /** Um so viele Felder ist der Zahlenring gedreht. */
  turn: number;
}

export interface TubeNotice extends FilmData {
  text: string;
  pose: FlixPose;
  ms: number;
  film?: TubeFilm;
  small?: string;
}

const SPIN_MS = 900;
const FRAME_MS = 33;
const SLOGAN_MS = 3600;
const FILM_MS = 5600;
/** So lange darf jemand überlegen, bis die Fledermäuse unruhig werden. */
const BORED_MS = 14000;
const TAU = Math.PI * 2;

/** Die runde Röhre der NACHTSCHICHT. Sie weiß, was zu sehen ist, und malt es Strich für Strich mit einem Strahl. */
export class TubeScreen {
  version = 0;
  calm = false;
  colourblind = false;
  private page: TubePage | null = null;
  private notice: (TubeNotice & { age: number }) | null = null;
  private slogans: readonly string[] = [];
  private ms = 0;
  private quietMs = 0;
  private wait = 0;
  private film = 0;
  private spin = { from: 0, to: 0, age: SPIN_MS };
  private drawn = '';

  /** Wie weit der Zahlenring gerade gedreht ist. Danach richten sich auch die Ziffern auf der Scheibe. */
  get turn(): number {
    const { from, to, age } = this.spin;
    const u = this.calm ? 1 : Math.min(age / SPIN_MS, 1);
    return from + (to - from) * (1 - (1 - u) ** 3);
  }

  show(page: TubePage | null): void {
    const turn = page?.turn ?? 0;
    // Immer in dieselbe Richtung weiter, nie zurück.
    if ((((this.spin.to - turn) % 20) + 20) % 20 !== 0) this.spin = { from: this.turn, to: this.spin.to + ((((turn - this.spin.to) % 20) + 20) % 20), age: 0 };
    if (page?.score !== this.page?.score || page?.seat !== this.page?.seat || page?.darts.length !== this.page?.darts.length) this.quietMs = 0;
    this.page = page;
  }

  advertise(slogans: readonly string[]): void {
    this.slogans = slogans;
  }

  tell(notice: TubeNotice): void {
    this.notice = { ...notice, age: 0 };
    this.quietMs = 0;
  }

  clearNotice(): void {
    this.notice = null;
  }

  shuffle(n: number): void {
    this.film = Math.abs(Math.floor(n)) % NIGHT_FILMS.length;
  }

  /** `true`, wenn neu gemalt werden soll. Ohne Bewegung nur bei neuem Inhalt. */
  update(dtMs: number): boolean {
    this.ms += dtMs;
    this.quietMs += dtMs;
    this.wait += dtMs;
    this.spin.age += dtMs;
    if (this.notice && (this.notice.age += dtMs) >= this.notice.ms) this.notice = null;
    if (this.wait < FRAME_MS) return false;
    this.wait %= FRAME_MS;
    const key = this.calm ? JSON.stringify([this.notice?.text, this.page, Math.floor(this.ms / SLOGAN_MS)]) : String(this.ms);
    if (key === this.drawn) return false;
    this.drawn = key;
    this.version += 1;
    return true;
  }

  paint(ink: Ink): void {
    const beam = new Beam(ink);
    const { notice, page, calm } = this;
    this.drawRim(beam);
    if (notice) return this.drawNotice(beam, notice);
    if (page && (calm || this.quietMs < BORED_MS)) return this.drawPage(beam, page);
    this.drawIdle(beam);
  }

  private drawRim(beam: Beam): void {
    const { page, turn } = this;
    beam.ring(0, 0, 0.985, UV.dim, 0.55);
    const marks = page?.rim ?? [];
    for (let k = 0; k < 20; k += 1) {
      const a = (k / 20) * TAU;
      const mark = marks.find(({ at }) => at === k);
      if (mark?.text) beam.text(mark.text, 0.87 * Math.sin(a), -0.87 * Math.cos(a), 0.12, mark.colour, 1.1);
      else beam.line([mark && !mark.dim ? 0.84 : 0.92, 0.965].flatMap((r) => [r * Math.sin(a), -r * Math.cos(a)]), mark?.colour ?? UV.dim, mark ? (mark.dim ? 0.5 : 1.2) : 0.6);
    }
    if (turn % 20 === 0) return;
    // Ein goldener Zeiger wandert mit der 20.
    const a = (-turn / 20) * TAU;
    beam.line([0.8 * Math.sin(a), -0.8 * Math.cos(a), 0.94 * Math.sin(a - 0.06), -0.94 * Math.cos(a - 0.06), 0.94 * Math.sin(a + 0.06), -0.94 * Math.cos(a + 0.06), 0.8 * Math.sin(a), -0.8 * Math.cos(a)], UV.gold, 1.2);
  }

  private drawPage(beam: Beam, { name, score, seat, darts, pose, note, round }: TubePage): void {
    const colour = (this.colourblind ? SEAT_DOTS_SAFE : SEAT_DOTS)[seat % SEAT_DOTS.length];
    const sway = this.calm ? 0 : 0.03 * Math.sin(this.ms / 900);
    beam.flix(pose, this.calm ? 0 : this.ms, sway, -0.55, 0.27);
    beam.text(name, 0, -0.17, 0.13, colour, 1, 1.35);
    beam.text(score, 0, 0.14, 0.34, UV.white, 1.1, 1.25);
    for (let i = 0; i < 3; i += 1) beam.text(darts[i] ?? '·', (i - 1) * 0.36, 0.47, 0.12, darts[i] ? UV.gold : UV.dim, 1, 0.33);
    if (note) beam.text(note, 0, 0.67, 0.085, UV.mint, 0.9, 1.05);
    // Die Runden stehen als Punkte unten im Bogen.
    if (round) for (let k = 0; k < round.of; k += 1) {
      const a = Math.PI + ((round.of - 1) / 2 - k) * 0.12;
      beam.dot(0.79 * Math.sin(a), -0.79 * Math.cos(a), k < round.at ? UV.pink : UV.dim, k === round.at - 1 ? 1.4 : 0.8);
    }
  }

  private drawNotice(beam: Beam, notice: TubeNotice & { age: number }): void {
    const { text, small, pose, film, colour, age, ms } = notice;
    const u = Math.min(age / ms, 1);
    if (film && !this.calm) playFilm(film, beam, age, u, notice);
    const pop = this.calm ? 1 : Math.min(1, 0.4 + age / 200);
    // Hat der Film oben seinen eigenen Auftritt, wartet Flix.
    const busy = film && ['falter', 'spinne', 'krone', 'dunkel', 'knoblauch', 'sonne'].includes(film) && !this.calm;
    if (!busy) beam.flix(pose, this.calm ? 0 : age, 0, -0.42, 0.34);
    beam.text(text, 0, 0.2, 0.26 * pop, colour, 1.25, 1.5, this.calm ? undefined : (i) => 0.025 * Math.sin(age / 120 + i * 0.8));
    if (small) beam.text(small, 0, 0.5, 0.11, UV.white, 1, 1.25);
  }

  private drawIdle(beam: Beam): void {
    const { slogans, ms, calm } = this;
    const lap = ms % (SLOGAN_MS * 2 + FILM_MS);
    if (!calm && lap >= SLOGAN_MS * 2) {
      const at = lap - SLOGAN_MS * 2;
      const id = NIGHT_FILMS[(this.film + Math.floor(ms / (SLOGAN_MS * 2 + FILM_MS))) % NIGHT_FILMS.length];
      return playFilm(id, beam, at, at / FILM_MS, { colour: UV.mint });
    }
    const slogan = slogans.length > 0 ? slogans[Math.floor(ms / SLOGAN_MS) % slogans.length] : '';
    beam.flix(calm || ms % 7200 < 3600 ? 'ruhe' : 'schlaeft', calm ? 0 : ms, 0, -0.42, 0.36);
    if (!calm) bat(beam, 0.62 * Math.sin(ms / 1500), 0.62 + 0.05 * Math.sin(ms / 240), 0.12, Math.sin(ms / 75), UV.violet, 0.8);
    const words = slogan.split(' ');
    // Lange Sprüche stehen in zwei Zeilen.
    let cut = words.length;
    while (cut > 1 && words.slice(0, cut).join(' ').length > 13) cut -= 1;
    const [first, second] = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    beam.text(first, 0, second ? 0.14 : 0.22, 0.17, UV.mint, 1.1, 1.55);
    if (second) beam.text(second, 0, 0.38, 0.17, UV.pink, 1.1, 1.35);
  }
}
