import { createRng } from '../rules/rng';

/** Ein Stück Straße in Metern. Alles auf der Strecke rechnet in Metern, quer in halben Straßenbreiten. */
export const PIECE = 5;
/** Halbe Breite der drei Spuren. */
export const HALF_M = 6.5;
export const LANES = [-0.64, 0, 0.64] as const;

export type Scene = 'stadt' | 'hafen' | 'berge';
export const SCENES: readonly Scene[] = ['stadt', 'hafen', 'berge'];
/** Nach so vielen Metern gibt es neue Zeit. Jede Gegend hat zwei Abschnitte. */
export const STAGE = 1500;
export const FINISH = STAGE * 6;

export interface Piece {
  /** Krümmung: links negativ. Bei ±5 muss man bei Vollgas voll einschlagen. */
  curve: number;
  /** Höhe am Anfang des Stücks. */
  y: number;
  scene: Scene;
}

/** Ein Ding am Straßenrand. `x` in halben Straßenbreiten. */
export interface Post {
  at: number;
  x: number;
  kind: PostKind;
}
export const POSTS = ['laterne', 'neon', 'kneipe', 'palme', 'haus', 'kran', 'kisten', 'boje', 'fisch', 'tanne', 'fels', 'huette', 'kuh', 'pfeil'] as const;
export type PostKind = (typeof POSTS)[number];
/** Halbe Breite zum Anstoßen in Metern. Was hier fehlt, steht nur da. */
export const POST_R: Partial<Record<PostKind, number>> = { laterne: 0.3, neon: 1, kneipe: 2.2, palme: 0.5, haus: 3, kran: 2, kisten: 2.6, boje: 0.7, fisch: 1.4, tanne: 0.9, fels: 1.5, huette: 2.8, pfeil: 0.9 };

const isBetween = (value: number, low: number, high: number): boolean => value >= low && value < high;

/** Länge in Stücken, Krümmung, Höhenunterschied. Von Hand gesetzt, damit man die Strecke lernen kann. */
const PLAN: readonly (readonly [length: number, curve: number, rise: number])[] = [
  // Stadt
  [36, 0, 0], [34, 2.2, 0], [22, 0, 4], [30, -2.6, -4], [18, 0, 0], [40, 3.2, 6], [24, -1.6, 0], [28, 0, -8], [34, -3.4, 0], [34, 0, 3],
  [26, 2.8, 0], [26, -2.8, 0], [30, 0, 8], [40, 3.8, -6], [20, 0, -4], [36, -3, 0], [30, 1.8, 0], [30, 0, 6], [32, -3.8, -8], [30, 0, 0],
  // Hafen
  [44, 1.2, 3], [30, 0, 0], [40, -4, 0], [20, 0, 9], [38, 0, -9], [36, 4, 0], [20, -2, 0], [40, 0, 2], [32, -4.4, 0],
  [30, 4.2, 5], [24, 0, -5], [40, -2.4, 0], [30, 0, 10], [30, 0, -10], [40, 4.6, 0], [26, 0, 0], [30, -4.4, 3], [30, 2.6, 0], [20, 0, 0],
  // Berge
  [36, -2.2, 12], [32, 4.4, 14], [22, 0, 6], [34, -4.8, 10], [28, 3.6, -8], [24, 0, -14], [38, 5, 6], [26, -4.6, 12], [30, 0, 8], [30, 2.4, 0],
  [34, -5, -10], [34, 4.8, -12], [24, 0, 10], [36, -4.2, 14], [22, 0, 0], [40, 5.2, -16], [30, -5, -12], [40, 0, -8], [40, 3, 0], [60, 0, 4]
];

const build = (): Piece[] => {
  const pieces: Piece[] = [];
  let height = 0;
  const count = FINISH / PIECE + 160;
  for (const [length, curve, rise] of PLAN) {
    const from = height;
    for (let i = 0; i < length; i += 1) {
      const u = (i + 0.5) / length;
      // Kurven gehen weich auf und zu, Kuppen rollen an und aus.
      const ease = Math.min(u * 4, (1 - u) * 4, 1);
      height = from + rise * (0.5 - Math.cos(Math.PI * ((i + 1) / length)) / 2);
      pieces.push({ curve: curve * ease, y: height, scene: SCENES[Math.min(Math.floor((pieces.length * PIECE) / (STAGE * 2)), 2)] });
    }
  }
  while (pieces.length < count) pieces.push({ curve: 0, y: height, scene: 'berge' });
  return pieces;
};
export const TRACK: readonly Piece[] = build();

export const pieceAt = (at: number): Piece => TRACK[Math.min(Math.max(Math.floor(at / PIECE), 0), TRACK.length - 1)];
/** Höhe der Straße, zwischen den Stücken weich. */
export const heightAt = (at: number): number => {
  const i = Math.min(Math.max(Math.floor(at / PIECE), 0), TRACK.length - 2);
  const before = i > 0 ? TRACK[i - 1].y : 0;
  return before + (TRACK[i].y - before) * Math.min(Math.max(at / PIECE - i, 0), 1);
};

const dress = (): Post[] => {
  const rng = createRng(3000);
  const posts: Post[] = [];
  const add = (at: number, x: number, kind: PostKind): void => void posts.push({ at, x, kind });
  for (let at = 40; at < FINISH + 600; at += 20) {
    const { curve, scene } = pieceAt(at);
    // In scharfen Kurven stehen außen Pfeile, dort ist sonst nichts im Weg.
    const outside = curve > 0 ? -1 : 1;
    if (Math.abs(curve) > 2.4) {
      if ((at / 20) % 2 === 0) add(at, outside * 1.42, 'pfeil');
    } else if (scene === 'stadt' && (at / 20) % 2 === 0) for (const side of [-1, 1]) add(at, side * 1.3, 'laterne');
    const side = rng.next() < 0.5 ? -1 : 1;
    const far = 1.9 + rng.next() * 1.4;
    const dice = rng.next();
    if (Math.abs(curve) > 2.4 && side === outside) continue;
    if (scene === 'stadt') add(at, side * (dice < 0.3 ? far + 1.3 : far), dice < 0.3 ? 'haus' : dice < 0.5 ? 'neon' : dice < 0.6 ? 'kneipe' : 'palme');
    else if (scene === 'hafen') {
      // Links liegt das Wasser, rechts der Kai.
      if (side < 0) add(at, -far - 0.3, 'boje');
      else add(at, dice < 0.25 ? far + 1 : far, dice < 0.25 ? 'kran' : dice < 0.62 ? 'kisten' : dice < 0.8 ? 'fisch' : 'palme');
    }
    else {
      add(at, side * far, dice < 0.62 ? 'tanne' : dice < 0.8 ? 'fels' : dice < 0.9 ? 'huette' : 'tanne');
      if (dice < 0.5) add(at + 7, -side * (far + 0.6), 'tanne');
    }
    if (scene === 'berge' && isBetween(dice, 0.92, 0.96)) add(at + 4, -side * 1.7, 'kuh');
  }
  return posts.sort((a, b) => a.at - b.at);
};
export const ROADSIDE: readonly Post[] = dress();

export const CARS = ['kugel', 'taxi', 'bulli', 'laster', 'sport'] as const;
export type CarKind = (typeof CARS)[number];
/** Halbe Breite und Länge in Metern. */
export const CAR: Record<CarKind, { r: number; long: number }> = {
  kugel: { r: 0.85, long: 3.4 },
  taxi: { r: 0.92, long: 4.5 },
  bulli: { r: 0.98, long: 4.6 },
  laster: { r: 1.25, long: 9 },
  sport: { r: 0.95, long: 4.3 }
};
/** Alle fahren gleich schnell, in m/s. So bleibt das Muster heil und nie staut sich die Straße zu. */
export const PACE = 32;
/** Auf dieser Länge bleibt immer eine Spur frei. */
const OPEN_M = 36;

export interface Traffic {
  key: number;
  kind: CarKind;
  /** Startpunkt. Wo ein Wagen gerade ist, folgt allein aus der Zeit. */
  from: number;
  lane: number;
  /** Wechselt die Spur, wenn man bis auf diese Entfernung herankommt. */
  shift: { near: number; to: number } | null;
}

const fill = (): Traffic[] => {
  const rng = createRng(77);
  const cars: Traffic[] = [];
  let at = 150;
  while (at < FINISH) {
    const hard = at / FINISH;
    const dice = rng.next();
    const kind: CarKind = dice < 0.3 ? 'kugel' : dice < 0.52 ? 'taxi' : dice < 0.72 ? 'bulli' : dice < 0.88 ? 'laster' : 'sport';
    const near = cars.filter((car) => car.from > at - OPEN_M);
    const busy = new Set(near.flatMap(({ lane: one, shift }) => (shift ? [one, shift.to] : [one])));
    const free = [0, 1, 2].filter((one) => !busy.has(one));
    // Sind schon zwei Spuren belegt, kommt dieser hinter einen von ihnen.
    const pool = free.length > 1 ? free : [0, 1, 2].filter((one) => busy.has(one));
    const lane = pool[Math.floor(rng.next() * pool.length)];
    const moves = rng.next() < 0.12 + hard * 0.3 && kind !== 'laster' && near.length === 0;
    const to = lane === 1 ? (rng.next() < 0.5 ? 0 : 2) : 1;
    cars.push({ key: cars.length, kind, from: at, lane, shift: moves ? { near: 55 + rng.next() * 40, to } : null });
    at += (74 - hard * 26) * (0.6 + rng.next() * 0.8);
  }
  return cars;
};
export const TRAFFIC: readonly Traffic[] = fill();

/** Turbokanister auf der Straße. */
export const CANS: readonly { at: number; x: number }[] = Array.from({ length: 21 }, (_, i) => ({ at: 330 + i * 415, x: LANES[(i * 7 + 2) % 3] }));
