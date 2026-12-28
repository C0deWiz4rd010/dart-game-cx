import type { Dot } from '../dotScenes';
import { GRID_H, STEP, strokesOf, strokeWidth } from './strokeFont';

/** Flix, die Fledermaus: Zeilen des Bilderbogens `board/flix.png`, je vier Bilder zu 32 × 32 Punkten. */
export const FLIX_POSES = { ruhe: { row: 0, ms: 460 }, jubel: { row: 1, ms: 95 }, weint: { row: 2, ms: 190 }, schlaeft: { row: 3, ms: 520 }, zeigt: { row: 4, ms: 240 }, staunt: { row: 5, ms: 130 }, frech: { row: 6, ms: 260 } } as const;
export type FlixPose = keyof typeof FLIX_POSES;
export const FLIX_SIZE = 32;

/** Womit gemalt wird. Alles in Einheiten der Röhre: Mitte 0, Rand 1, y nach unten. */
export interface Ink {
  /** Ein Zug aus Punkten x, y, x, y … `power` ist die Helligkeit des Strahls. */
  stroke(points: readonly number[], colour: Dot, power: number): void;
  /** Flix, Mitte und halbe Höhe. */
  flix(pose: FlixPose, frame: number, x: number, y: number, half: number): void;
}

/** Bequeme Formen auf dem Strahl. */
export class Beam {
  constructor(private readonly ink: Ink) {}

  line(points: readonly number[], colour: Dot, power = 1): void {
    this.ink.stroke(points, colour, power);
  }

  dot(x: number, y: number, colour: Dot, power = 1): void {
    this.ink.stroke([x, y, x, y], colour, power);
  }

  /** Bogen von `from` bis `to` im Bogenmaß, 0 ist oben, im Uhrzeigersinn. */
  arc(x: number, y: number, r: number, from: number, to: number, colour: Dot, power = 1, steps = 0): void {
    const n = steps || Math.max(3, Math.ceil(Math.abs(to - from) * 7));
    this.line(Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n).flatMap((a) => [x + r * Math.sin(a), y - r * Math.cos(a)]), colour, power);
  }

  ring(x: number, y: number, r: number, colour: Dot, power = 1, corners = 0, turn = 0): void {
    this.arc(x, y, r, turn, turn + Math.PI * 2, colour, power, corners);
  }

  /** `at` ist die Mitte der Zeile, `size` die Höhe der Buchstaben. Zu lange Texte werden kleiner. */
  text(text: string, x: number, y: number, size: number, colour: Dot, power = 1, max = 1.6, wobble?: (letter: number) => number): void {
    const upper = text.replace(/ß/g, 'ẞ').toUpperCase().replace(/ẞ/g, 'ß');
    const wide = strokeWidth(upper);
    const s = wide * size > max ? max / wide : size;
    const left = x - (wide * s) / 2;
    [...upper].forEach((char, i) => {
      const dy = wobble?.(i) ?? 0;
      for (const run of strokesOf(char)) this.line(run.map((v, k) => (k % 2 === 0 ? left + (i * STEP + v / GRID_H) * s : y + dy + (v / GRID_H - 0.5) * s)), colour, power);
    });
  }

  flix(pose: FlixPose, ageMs: number, x: number, y: number, half: number): void {
    this.ink.flix(pose, Math.floor(ageMs / FLIX_POSES[pose].ms) % 4, x, y, half);
  }
}
