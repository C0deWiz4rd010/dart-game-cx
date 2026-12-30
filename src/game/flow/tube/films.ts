import type { Dot } from '../dotScenes';
import type { Beam } from './beam';
import { pixelsText } from '../../../ui/texts/pixels';

export const UV = {
  violet: [168, 96, 255], pink: [255, 70, 214], mint: [60, 255, 180], cyan: [70, 214, 255], gold: [255, 206, 70], red: [255, 60, 92], white: [240, 232, 255], dim: [92, 62, 160]
} as const satisfies Record<string, Dot>;

/** Kurze Filme zu dem, was gerade passiert. */
export type TubeFilm = 'tunnel' | 'schwarm' | 'blitz' | 'echo' | 'spirale' | 'biss' | 'kreisel' | 'falter' | 'spinne' | 'krone' | 'dunkel' | 'knoblauch' | 'sonne';
/** Für die Pausen. */
export const NIGHT_FILMS = ['burg', 'geist', 'mond', 'spinnennetz', 'wuerfel', 'schwarm'] as const;
export type NightFilm = (typeof NIGHT_FILMS)[number];

export interface FilmData {
  colour: Dot;
  /** Platz im Zahlenring, 0 ist oben, im Uhrzeigersinn. */
  at?: number;
  /** Weite, etwa Felder bis zum Falter. */
  n?: number;
}

/** `ms` seit dem Anfang, `u` von 0 bis 1 bis zum Ende. */
type Film = (beam: Beam, ms: number, u: number, data: FilmData) => void;

const TAU = Math.PI * 2;
const noise = (n: number): number => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const ease = (u: number): number => 1 - (1 - Math.min(Math.max(u, 0), 1)) ** 3;

/** Kleine Fledermaus aus einem einzigen Zug, `flap` von -1 bis 1. */
export const bat = (beam: Beam, x: number, y: number, s: number, flap: number, colour: Dot, power = 1): void => {
  const w = -0.55 * flap;
  beam.line([-1, w, -0.72, 0.18 + w * 0.3, -0.5, 0.05, -0.3, 0.25, -0.13, 0.1, 0, 0.3, 0.13, 0.1, 0.3, 0.25, 0.5, 0.05, 0.72, 0.18 + w * 0.3, 1, w, 0.45, -0.18 + w * 0.4, 0.14, -0.08, 0.12, -0.32, 0, -0.2, -0.12, -0.32, -0.14, -0.08, -0.45, -0.18 + w * 0.4, -1, w].map((v, i) => (i % 2 === 0 ? x : y) + v * s), colour, power);
};

const swarm: Film = (beam, ms, _u, { colour }) => {
  for (let i = 0; i < 9; i += 1) {
    const life = (ms / 1500 + noise(i)) % 1;
    const a = noise(i + 40) * TAU + life * 0.7;
    const r = life ** 1.6 * 1.15;
    bat(beam, r * Math.sin(a), -r * Math.cos(a), 0.04 + 0.22 * life, Math.sin(ms / 55 + i * 2), i % 3 === 0 ? colour : i % 3 === 1 ? UV.pink : UV.violet, 0.5 + 0.5 * life);
  }
};

const web = (beam: Beam, r: number, colour: Dot, power: number, turn = 0): void => {
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * TAU + turn;
    beam.line([0, 0, r * Math.sin(a), -r * Math.cos(a)], colour, power * 0.6);
    for (let ring = 1; ring <= 4; ring += 1) {
      const [q, b] = [(r * ring) / 4.2, a + TAU / 8];
      const sag = 0.82;
      beam.line([q * Math.sin(a), -q * Math.cos(a), q * sag * Math.sin((a + b) / 2), -q * sag * Math.cos((a + b) / 2), q * Math.sin(b), -q * Math.cos(b)], colour, power);
    }
  }
};

const spider = (beam: Beam, x: number, y: number, s: number, ms: number): void => {
  beam.line([x, -1, x, y - s], UV.dim, 0.8);
  beam.ring(x, y, s, UV.pink, 1, 10);
  beam.dot(x - s * 0.35, y + s * 0.3, UV.white);
  beam.dot(x + s * 0.35, y + s * 0.3, UV.white);
  for (const side of [-1, 1]) for (let k = 0; k < 4; k += 1) {
    const lift = Math.sin(ms / 110 + k) * s * 0.25;
    const at = y - s * 0.5 + k * s * 0.42;
    beam.line([x + side * s * 0.8, at, x + side * s * 1.7, at - s * 0.7 + lift, x + side * s * 2.3, at + s * 0.5 + lift], UV.pink, 0.8);
  }
};

const FILMS: Record<TubeFilm | NightFilm, Film> = {
  schwarm: swarm,
  /** Flug durch einen drehenden Schacht. */
  tunnel: (beam, ms, _u, { colour }) => {
    for (let i = 0; i < 8; i += 1) {
      const z = (i + 1 - ((ms / 170) % 1)) / 8;
      beam.ring(0, 0, 0.1 / (z + 0.02), i % 2 ? colour : UV.violet, 1.15 - z, 6, z * 2.4 + ms / 1400);
    }
  },
  blitz: (beam, ms, u, { colour }) => {
    for (let k = 0; k < 3; k += 1) {
      const seed = Math.floor(ms / 90) * 7 + k * 31;
      const points = [0.5 * (noise(seed) - 0.5), -1];
      for (let i = 1; i <= 7; i += 1) points.push((noise(seed + i) - 0.5) * 0.7, -1 + (i / 7) * 1.9);
      beam.line(points, k === 0 ? UV.white : colour, 1.1 * (1 - u));
    }
  },
  /** Schallwellen laufen vom Einschlag aus und kommen zurück. */
  echo: (beam, ms, _u, { colour, at = 0, n = 0 }) => {
    const a = (at / 20) * TAU;
    const [x, y] = [0.78 * Math.sin(a), -0.78 * Math.cos(a)];
    for (let k = 0; k < 4; k += 1) {
      const r = (ms / 700 - k * 0.22) % 1.9;
      if (r > 0) beam.ring(x, y, r, colour, 0.9 * (1 - r / 1.9));
    }
    // So weit kann er zu beiden Seiten sitzen.
    const reach = (n / 20) * TAU;
    beam.arc(0, 0, 0.88, a - reach, a + reach, colour, 0.8);
    for (const side of [-1, 1]) beam.line([0.8, 0.97].flatMap((r) => [r * Math.sin(a + side * reach), -r * Math.cos(a + side * reach)]), UV.white, 1);
  },
  spirale: (beam, ms, u, { colour }) => {
    for (let arm = 0; arm < 3; arm += 1) {
      const points: number[] = [];
      for (let i = 0; i <= 26; i += 1) {
        const [r, a] = [(i / 26) * 0.97 * ease(u * 3), (arm / 3) * TAU + i * 0.21 - ms / 240];
        points.push(r * Math.sin(a), -r * Math.cos(a));
      }
      beam.line(points, [colour, UV.pink, UV.cyan][arm], 0.9);
    }
  },
  /** Zwei Zahnreihen klappen zu. */
  biss: (beam, _ms, u) => {
    const gap = u < 0.35 ? 0.75 * (1 - ease(u / 0.35)) : u < 0.7 ? 0 : 0.75 * ease((u - 0.7) / 0.3);
    for (const side of [-1, 1]) {
      const points: number[] = [];
      for (let i = 0; i <= 12; i += 1) {
        const x = -0.9 + (i / 12) * 1.8;
        const long = i === 3 || i === 9;
        const root = 0.42 - 0.12 * Math.cos(x * 1.6);
        points.push(x, side * (gap + (i % 2 ? (long ? -0.16 : 0.05) * (side < 0 ? 1 : 0.6) : root)));
      }
      beam.line(points, UV.white, 1);
      beam.line([-0.95, side * (gap + 0.5), 0, side * (gap + 0.62), 0.95, side * (gap + 0.5)], UV.pink, 0.8);
    }
    if (u > 0.35) for (const x of [-0.45, 0.45]) {
      const fall = (u - 0.35) * 1.3;
      beam.line([x, 0.05 + fall * 0.5, x - 0.035, 0.13 + fall, x, 0.18 + fall, x + 0.035, 0.13 + fall, x, 0.05 + fall * 0.5], UV.red, 1);
    }
  },
  /** Der Zahlenring kommt zum Stehen. */
  kreisel: (beam, _ms, u, { colour }) => {
    const turn = (1 - ease(u * 1.3)) * 7;
    for (let k = 0; k < 20; k += 1) {
      const a = (k / 20) * TAU + turn;
      beam.line([0.72, 0.95].flatMap((r) => [r * Math.sin(a), -r * Math.cos(a)]), k === 0 ? UV.gold : k % 2 ? UV.violet : colour, k === 0 ? 1.2 : 0.8);
    }
    beam.line([0, -0.66, -0.06, -0.54, 0.06, -0.54, 0, -0.66], UV.white, 1);
  },
  /** Ein Netz zieht sich um den Falter. */
  falter: (beam, ms, u) => {
    const [x, y] = [Math.sin(ms / 230) * 0.4 * (1 - u), -0.42 + Math.cos(ms / 170) * 0.18 * (1 - u)];
    const open = 0.35 + 0.65 * Math.abs(Math.sin(ms / 60));
    for (const s of [-1, 1]) {
      beam.line([x, y - 0.02, x + s * 0.26 * open, y - 0.22, x + s * 0.3 * open, y - 0.02, x, y + 0.02, x + s * 0.2 * open, y + 0.17, x, y + 0.08], UV.mint, 1.1);
      beam.line([x, y - 0.06, x + s * 0.07, y - 0.2], UV.gold, 0.9);
    }
    beam.line([x, y - 0.07, x, y + 0.13], UV.gold, 1.2);
    beam.ring(x, y, 0.32 + 0.7 * (1 - ease(u * 1.6)), UV.white, 0.7, 12, ms / 500);
  },
  spinne: (beam, ms, u) => spider(beam, 0, -0.42 + 0.16 * Math.sin(ms / 260) - 0.7 * (1 - ease(u * 3)), 0.12, ms),
  krone: (beam, ms, u, { colour }) => {
    const y = -0.5 - 0.6 * (1 - ease(u * 5));
    beam.line([-0.36, y + 0.2, -0.42, y - 0.12, -0.2, y + 0.04, 0, y - 0.22, 0.2, y + 0.04, 0.42, y - 0.12, 0.36, y + 0.2, -0.36, y + 0.2], UV.gold, 1.2);
    for (let k = 0; k < 12; k += 1) {
      const life = (ms / 900 + noise(k)) % 1;
      const a = noise(k + 9) * TAU;
      beam.line([life * 0.95, life * 0.95 + 0.07].flatMap((r) => [r * Math.sin(a), -r * Math.cos(a)]), k % 2 ? colour : UV.pink, 1 - life);
    }
  },
  /** Die Lampe schwingt noch einmal und geht aus. */
  dunkel: (beam, ms, u, { colour }) => {
    const on = u < 0.45 && Math.floor(ms / 70) % 5 !== 3;
    const x = 0.14 * Math.sin(ms / 210) * (1 - u);
    beam.line([0, -1, x, -0.68], UV.dim, 0.9);
    beam.arc(x, -0.46, 0.17, -2.5, 2.5, on ? colour : UV.dim, on ? 1.2 : 0.7);
    beam.line([x - 0.1, -0.33, x - 0.07, -0.25, x + 0.07, -0.25, x + 0.1, -0.33], on ? colour : UV.dim, 0.8);
    if (on) for (let k = 0; k < 7; k += 1) beam.line([0.24, 0.32].flatMap((r) => [x + r * Math.sin(-1.5 + k * 0.5), -0.46 - r * Math.cos(-1.5 + k * 0.5)]), colour, 0.8);
    else beam.arc(x + 0.05, -0.5 - u * 0.3, 0.06 + 0.1 * u, 0, 4.4, UV.dim, 0.9 * (1 - u));
  },
  knoblauch: (beam, ms, u) => {
    const y = -0.45;
    for (const bow of [0.24, 0.12]) for (const s of [-1, 1]) beam.line([0, y - 0.26, s * bow * 0.5, y - 0.12, s * bow, y + 0.06, s * bow * 0.7, y + 0.2, 0, y + 0.22], UV.white, 1);
    beam.line([0, y - 0.26, 0.04, y - 0.38], UV.mint, 1);
    beam.ring(0, y, 0.36 + 0.03 * Math.sin(ms / 120), UV.mint, 0.9 * (1 - u * 0.5), 8, ms / 900);
  },
  sonne: (beam, ms, u) => {
    const y = 0.1 - 0.5 * ease(u * 1.4);
    beam.arc(0, y, 0.3, -Math.PI / 2, Math.PI / 2, UV.gold, 1.2);
    beam.line([-0.95, y, 0.95, y], UV.pink, 0.8);
    for (let k = 0; k < 7; k += 1) beam.line([0.38, 0.5 + 0.05 * Math.sin(ms / 160 + k)].flatMap((r) => [r * Math.sin(-1.35 + k * 0.45), y - r * Math.cos(-1.35 + k * 0.45)]), UV.gold, 0.9);
  },

  /** Ein Schloss dreht sich im Mondlicht. */
  burg: (beam, ms) => {
    const turn = ms / 2600;
    const at = (x: number, y: number, z: number): [number, number] => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const depth = 1 / (2.6 + x * s + z * c);
      return [(x * c - z * s) * depth * 1.9, 0.42 - y * depth * 1.9 + (z * c + x * s) * 0.08];
    };
    const tower = (x: number, z: number, r: number, high: number, colour: Dot): void => {
      const corners = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([dx, dz]) => [x + dx, z + dz]);
      const tip = at(x, high + 0.42, z);
      corners.forEach(([cx, cz], i) => {
        const [nx, nz] = corners[(i + 1) % 4];
        beam.line([...at(cx, 0, cz), ...at(cx, high, cz), ...at(nx, high, nz)], colour, 0.85);
        beam.line([...at(cx, high, cz), ...tip], UV.pink, 0.85);
      });
    };
    tower(0, 0, 0.26, 0.85, UV.violet);
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) tower(x, z, 0.13, 0.5, UV.cyan);
    const wall = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [-0.6, -0.6]];
    beam.line(wall.flatMap(([x, z]) => at(x, 0.26, z)), UV.violet, 0.8);
    beam.ring(0.5, -0.62, 0.15, UV.gold, 0.9);
    bat(beam, 0.75 * Math.sin(ms / 900), -0.55 + 0.1 * Math.sin(ms / 300), 0.13, Math.sin(ms / 70), UV.white, 0.9);
  },
  geist: (beam, ms) => {
    const [x, y] = [0.42 * Math.sin(ms / 1100), -0.12 + 0.12 * Math.sin(ms / 420)];
    const hem: number[] = [];
    for (let i = 0; i <= 8; i += 1) hem.push(x + 0.3 - i * 0.075, y + 0.42 + (i % 2 ? 0.09 : 0) + 0.03 * Math.sin(ms / 150 + i));
    beam.arc(x, y, 0.3, -Math.PI / 2, Math.PI / 2, UV.white, 1);
    beam.line([x + 0.3, y, ...hem, x - 0.3, y], UV.white, 1);
    const shut = ms % 2600 < 160;
    for (const s of [-1, 1]) if (shut) beam.line([x + s * 0.1 - 0.05, y, x + s * 0.1 + 0.05, y], UV.cyan); else beam.ring(x + s * 0.1, y, 0.05, UV.cyan, 1.1, 8);
    beam.ring(x, y + 0.16, 0.045, UV.pink, 0.9, 8);
    beam.text(pixelsText.boo, x + 0.52, y - 0.3, 0.13, UV.pink, ms % 2400 < 900 ? 1 : 0);
  },
  /** Der Mond, vor dem ab und zu jemand vorbeifliegt. */
  mond: (beam, ms) => {
    beam.ring(0, -0.05, 0.62, UV.gold, 0.9);
    for (const [cx, cy, r] of [[-0.22, -0.28, 0.12], [0.25, 0.1, 0.17], [-0.15, 0.24, 0.08], [0.18, -0.36, 0.06]]) beam.ring(cx, cy, r, UV.gold, 0.5);
    for (let i = 0; i < 3; i += 1) {
      const way = ((ms / 4200 + i * 0.37) % 1.4) - 0.2;
      bat(beam, -1.1 + way * 2.2, -0.2 + i * 0.2 + 0.08 * Math.sin(ms / 260 + i * 2), 0.15 + 0.05 * i, Math.sin(ms / 75 + i), i === 1 ? UV.pink : UV.violet, 1);
    }
  },
  spinnennetz: (beam, ms) => {
    web(beam, 0.95, UV.violet, 0.7, 0.2);
    spider(beam, 0.3 * Math.sin(ms / 900), 0.1 + 0.45 * Math.sin(ms / 1300), 0.1, ms);
  },
  /** Ein Drahtwürfel, in dem ein zweiter steckt. */
  wuerfel: (beam, ms) => {
    const [a, b] = [ms / 1300, ms / 1900];
    const cube = (size: number, colour: Dot, dir: number): number[][] => {
      const corners = Array.from({ length: 8 }, (_, i) => {
        const [x, y, z] = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
        const [x1, z1] = [x * Math.cos(a * dir) - z * Math.sin(a * dir), x * Math.sin(a * dir) + z * Math.cos(a * dir)];
        const [y1, z2] = [y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
        const depth = size / (1 + z2 * 0.18);
        return [x1 * depth, y1 * depth];
      });
      for (let i = 0; i < 8; i += 1) for (const bit of [1, 2, 4]) if (!(i & bit)) beam.line([...corners[i], ...corners[i | bit]], colour, 0.9);
      return corners;
    };
    const [out, inner] = [cube(0.46, UV.cyan, 1), cube(0.2, UV.pink, 1)];
    out.forEach((corner, i) => beam.line([...corner, ...inner[i]], UV.violet, 0.6));
  }
};

export const playFilm = (id: TubeFilm | NightFilm, beam: Beam, ms: number, u: number, data: FilmData): void => FILMS[id](beam, ms, u, data);
export const ALL_FILMS = Object.keys(FILMS) as (TubeFilm | NightFilm)[];
