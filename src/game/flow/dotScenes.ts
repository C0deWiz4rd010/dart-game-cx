import { GLYPH_W, glyphOf, letters, textWidth } from './pixelFont';

/** Punkte der Anzeige über der Scheibe. */
export const SCREEN_W = 112;
export const SCREEN_H = 26;
/** Farben als Bytes in sRGB. */
export type Dot = readonly [number, number, number];

/** Kleine Filme, die etwas aus dem Spiel erzählen. */
export type SceneId =
  | 'max' | 'ringe' | 'walzen' | 'zwilling' | 'steppe' | 'autsch' | 'kruemel' | 'flammen' | 'pokal' | 'vorhang'
  | 'laster' | 'ufo' | 'schieber' | 'weg' | 'puls' | 'schnecke' | 'fruehstueck' | 'schnaps' | 'rennen';
/** Unfug für die Pausen. */
export const IDLE_FILMS = ['pong', 'schlange', 'mampf', 'aquarium', 'warp', 'disco', 'angeln', 'mond'] as const;
export type FilmId = (typeof IDLE_FILMS)[number];

export interface SceneData {
  text: string;
  colour: Dot;
  /** Punktzahl, die zerbröselt oder brennt, oder die Felder des Auswegs. */
  extra?: string;
  /** Alle am Tisch für das Rennen, `share` 0..1 ist der Weg bis zum Ziel. */
  runners?: readonly { name: string; share: number; colour: Dot }[];
}

/** Worauf eine Szene malt. Pit nimmt die Bilder seines Bogens, `flip` schaut nach links. */
export interface Stage {
  dot(x: number, y: number, colour: Dot): void;
  pit(pose: 'ruhe' | 'jubel' | 'weint' | 'schlaeft' | 'zeigt' | 'staunt' | 'frech', x: number, frame: number, y?: number): void;
}

const [RED, GOLD, AMBER, WHITE, BLUE, GREEN, PINK, MINT, DIM] = [
  [255, 61, 94], [255, 200, 58], [255, 176, 32], [255, 246, 224], [70, 160, 255], [70, 255, 150], [255, 79, 158], [70, 255, 180], [122, 82, 20]
] as const satisfies readonly Dot[];
const PARTY: readonly Dot[] = [GOLD, RED, BLUE, GREEN, PINK, WHITE];
/** Links steht Pit, der Rest gehört der Szene. */
const LEFT = 27;
const MID = (LEFT + SCREEN_W) / 2;

const noise = (n: number): number => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const fade = ([r, g, b]: Dot, k: number): Dot => [r * k, g * k, b * k];
const clamp = (v: number, a = 0, b = 1): number => Math.min(Math.max(v, a), b);
/** Schießt etwas über das Ziel hinaus und federt zurück. */
const bounce = (u: number): number => (u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2);

type Point = readonly [x: number, y: number, letter: number];
const written = new Map<string, readonly Point[]>();
/** Alle Leuchtpunkte eines Texts, damit Szenen sie einzeln werfen können. */
const pointsOf = (text: string, size: number): readonly Point[] => {
  const key = `${size}${text}`;
  const known = written.get(key);
  if (known) return known;
  const out: Point[] = [];
  letters(text).forEach((char, n) => glyphOf(char).forEach((row, j) => row.forEach((lit, i) => {
    if (lit) for (let k = 0; k < size * size; k += 1) out.push([n * (GLYPH_W + 1) * size + i * size + (k % size), j * size + Math.floor(k / size), n]);
  })));
  if (written.size > 80) written.clear();
  written.set(key, out);
  return out;
};

const write = (stage: Stage, text: string, x: number, y: number, colour: Dot, size = 1, from = 0): void => {
  for (const [dx, dy] of pointsOf(text, size)) if (x + dx >= from) stage.dot(x + dx, y + dy, colour);
};
const startOf = (text: string, size: number, middle = MID): number => Math.round(middle - textWidth(text, size) / 2);
/** Mittig, so groß es passt. Was zu lang ist, läuft einmal durch. */
const title = (stage: Stage, text: string, y: number, colour: Dot, u: number, left = LEFT): void => {
  const room = SCREEN_W - left;
  if (textWidth(text, 2) <= room) return write(stage, text, startOf(text, 2, (left + SCREEN_W) / 2), y, colour, 2);
  if (textWidth(text) <= room) return write(stage, text, startOf(text, 1, (left + SCREEN_W) / 2), y + 4, colour);
  write(stage, text, Math.round(left - clamp((u - 0.12) / 0.76) * (textWidth(text, 2) - room)), y, colour, 2, left);
};

/** Sprites aus Zeilen, ein Buchstabe je Punkt. */
const INK: Record<string, Dot> = { r: RED, g: GOLD, a: AMBER, w: WHITE, b: BLUE, n: GREEN, p: PINK, m: MINT, d: DIM, k: [30, 22, 40], l: [150, 160, 190], h: [150, 84, 40], v: [170, 90, 255] };
/** Malt alles in einer Farbe. */
const tint = (stage: Stage, colour: Dot): Stage => ({ dot: (x, y) => stage.dot(x, y, colour), pit: stage.pit });
const draw = (stage: Stage, rows: string, x: number, y: number, flip = false): void =>
  rows.split(' ').forEach((row, j) => [...row].forEach((cell, i) => cell !== '.' && stage.dot(Math.round(x) + (flip ? row.length - 1 - i : i), Math.round(y) + j, INK[cell])));

const DART = 'rr.......... .rrrggggllll rr..........';
const CUP = 'gggggggggg g.gggggg.g g.gwgggg.g g.gwgggg.g .gggwgggg. ...gggg... ....gg.... ....gg.... ...gggg... ..hhhhhh.. ..hhhhhh..';
const SNAIL = '...........w.w ....aaa....m.m ...aagaa...mmm ..aaggaaa..mmm ..aagaaaa.mmmm ..aaaaaaa.mmm. .mmmmmmmmmmm.. mmmmmmmmmmmm..';
const UFO = '......mmmm...... ....mmmmmmmm.... ..llllllllllll.. llglllrlllglllll ..llllllllllll..';
const TRUCK = 'bbbbb... bwwwbb.. bwwwbbb. bbbbbbbb bbbbbbbg kkbbbkkb .kk..kk.';
const GLASS = 'w...w w...w wgggw wgggw .www. ..w.. ..w.. .www.';
const EGG = '...wwwww..... .wwwgggww.... wwwggggwwww.. wwwggggwwwww. .wwwggwwwwww. ...wwwwwww...';
const FISH = ['.aa...a aawaaaa aaaaaa. .aa...a', '.aa.... aawaaaa aaaaaaa .aa....'] as const;
const HEART = '.r.r. rrrrr rrrrr .rrr. ..r..';

/** Kurve eines Herzschlags, Spalte für Spalte. Was fehlt, ist die Grundlinie. */
const HEARTBEAT: Record<number, number> = { 6: 18, 7: 17, 8: 18, 11: 21, 12: 15, 13: 10, 14: 17, 15: 24, 16: 21, 20: 18, 21: 17, 22: 17, 23: 18 };

const spark = (stage: Stage, x: number, y: number, age: number, seed: number, big = 13): void => {
  const u = age / 760;
  if (u < 0 || u > 1) return;
  const colour = PARTY[Math.floor(noise(seed) * PARTY.length)];
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2 + seed;
    const r = big * (1 - (1 - u) ** 2) * (i % 2 ? 1 : 0.62);
    stage.dot(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8 + u * u * 5), u < 0.15 ? WHITE : fade(i % 2 ? colour : GOLD, 1 - u * 0.75));
  }
};
/** Raketen steigen auf und platzen. */
const fireworks = (stage: Stage, age: number, every: number, from: number): void => {
  for (let i = Math.max(0, Math.floor(age / every) - 3); i * every <= age; i += 1) {
    const t = age - i * every;
    const [x, y] = [from + noise(i * 3.1) * (SCREEN_W - from - 6), 5 + noise(i * 5.7) * 8];
    if (t < 280) for (let k = 0; k < 3; k += 1) stage.dot(Math.round(x), Math.round(26 - ((26 - y) * t) / 280 + k), fade(AMBER, 1 - k * 0.3));
    else spark(stage, x, y, t - 280, i + 1);
  }
};
const confetti = (stage: Stage, age: number, count = 26): void => {
  for (let i = 0; i < count; i += 1) {
    const y = ((age * (0.012 + noise(i) * 0.014) + noise(i * 2.3) * 40) % 34) - 5;
    const x = LEFT + noise(i * 7.7) * (SCREEN_W - LEFT) + Math.sin(age / 260 + i) * 2;
    stage.dot(Math.round(x), Math.round(y), Math.floor(age / 120 + i) % 3 ? PARTY[i % PARTY.length] : WHITE);
  }
};

type Paint = (stage: Stage, age: number, u: number, data: SceneData) => void;

export const SCENES: Record<SceneId, Paint> = {
  // Drei Ziffern krachen herunter, dann brennt der Himmel.
  max: (stage, age, _u, { text }) => {
    fireworks(stage, age - 350, 230, LEFT);
    const digits = letters(text.replace('!', ''));
    const x = startOf(digits.join(''), 3);
    digits.forEach((digit, i) => {
      const fall = bounce(clamp((age - i * 150) / 260));
      if (age > i * 150) write(stage, digit, x + i * 18, Math.round(-22 + fall * 25), age < 600 ? WHITE : PARTY[(Math.floor(age / 130) + i) % 5], 3);
    });
    stage.pit('jubel', 0, Math.floor(age / 100), Math.floor(age / 150) % 2 ? 0 : 1);
  },
  // Die Anzeige wird selbst zur Scheibe.
  ringe: (stage, age, _u, { text }) => {
    const open = clamp(age / 420) * 70;
    for (let y = 0; y < SCREEN_H; y += 1) for (let x = LEFT; x < SCREEN_W; x += 1) {
      const d = Math.hypot(x + 0.5 - MID, (y + 0.5 - 13) * 1.15);
      const band = Math.floor((d - age * 0.024 + 400) / 5) % 2;
      if (d < open && d > (age > 420 ? 0 : 3)) stage.dot(x, y, fade(band ? RED : GREEN, age > 420 ? 0.32 : 0.8));
    }
    if (age < 420) return void stage.pit('staunt', 0, Math.floor(age / 90));
    const x = startOf(text, 2);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) write(stage, text, x + dx, 6 + dy, [0, 0, 0], 2);
    write(stage, text, x, 6, Math.floor(age / 110) % 2 ? WHITE : GOLD, 2);
    stage.pit('jubel', 0, Math.floor(age / 100));
  },
  // Einarmiger Bandit: Jede Walze rastet einzeln ein.
  walzen: (stage, age, _u, { text, colour }) => {
    const chars = letters(text.replace('!', ''));
    const x = startOf(chars.join(''), 2);
    const done = age > 160 + chars.length * 130;
    chars.forEach((char, i) => {
      const left = x + i * 12;
      for (let y = 2; y < 24; y += 1) for (const side of [-1, 10]) stage.dot(left + side, y, done && Math.floor(age / 90 + y / 3) % 2 ? WHITE : DIM);
      const stop = 160 + i * 130;
      if (age >= stop) return write(stage, char, left, 6, done && Math.floor(age / 120) % 2 ? WHITE : colour, 2);
      const roll = (age * 0.12) % 18;
      for (const k of [-1, 0, 1]) {
        const y = 6 + roll + k * 18;
        for (const [dx, dy] of pointsOf('T2D8'[(Math.floor(age / 150) + i + k + 4) % 4], 2)) if (y + dy >= 2 && y + dy < 24) stage.dot(left + dx, Math.round(y + dy), fade(AMBER, 0.55));
      }
    });
    if (done) for (let i = 0; i < 8; i += 1) stage.dot(Math.round(MID + (i % 2 ? 1 : -1) * (24 + ((age / 14 + i * 9) % 20))), 2 + ((i * 5) % 22), GOLD);
    stage.pit(done ? 'jubel' : 'staunt', 0, Math.floor(age / 100));
  },
  // Zwei Hälften knallen zusammen.
  zwilling: (stage, age, _u, { text, colour }) => {
    const x = startOf(text, 2);
    const gap = Math.round((1 - clamp(age / 260)) * 60);
    for (const [dx, dy] of pointsOf(text, 2)) stage.dot(x + dx + (dy < 7 ? -gap : gap), 6 + dy, age > 260 && age < 360 ? WHITE : colour);
    const t = age - 260;
    if (t > 0 && t < 420) for (let i = 0; i < 18; i += 1) stage.dot(Math.round(MID + (noise(i) - 0.5) * (30 + t * 0.2)), Math.round(13 + (noise(i * 3) - 0.5) * t * 0.09), i % 2 ? GOLD : WHITE);
    stage.pit('jubel', 0, Math.floor(age / 110));
  },
  // Stille, Wind, ein rollender Busch.
  steppe: (stage, age, _u, { text }) => {
    for (let x = LEFT; x < SCREEN_W; x += 1) stage.dot(x, 25, noise(x) < 0.7 ? DIM : AMBER);
    title(stage, text, 3, fade(RED, 0.85), 0);
    const x = LEFT - 8 + age * 0.12;
    const y = 20 - Math.abs(Math.sin(age / 130)) * 6;
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4 + age / 110;
      const r = 1 + (i % 5);
      stage.dot(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), i % 3 ? [176, 122, 52] : AMBER);
    }
    stage.pit('staunt', 0, Math.floor(age / 160));
  },
  // Der Dart fliegt an die Wand und kommt zurück.
  autsch: (stage, age, _u, { text }) => {
    for (let y = 0; y < SCREEN_H; y += 1) stage.dot(SCREEN_W - 5, y, DIM);
    if (age < 220) draw(stage, DART, LEFT + (age / 220) * 66, 11);
    else {
      const t = age - 220;
      draw(stage, DART, 94 - t * 0.05, 11 + (t / 95) ** 2 - t * 0.02, Math.floor(t / 80) % 2 === 0);
      if (t < 160) for (let i = 0; i < 8; i += 1) stage.dot(Math.round(104 - Math.abs(Math.cos(i)) * t * 0.06), Math.round(12 + Math.sin(i * 0.8 - 2.6) * t * 0.07), WHITE);
      write(stage, text, startOf(text, 1, 62), 9, Math.floor(t / 90) % 2 ? RED : WHITE);
    }
    stage.pit('staunt', 0, Math.floor(age / 110));
  },
  // Die schöne Punktzahl zerfällt zu Schutt.
  kruemel: (stage, age, _u, { text, extra = '' }) => {
    const x = startOf(extra, 2);
    for (const [i, [dx, dy]] of pointsOf(extra, 2).entries()) {
      const t = Math.max(0, age - 260 - noise(i) * 420);
      const y = Math.min(6 + dy + (t / 62) ** 2, 25 - Math.floor(noise(i * 9.1) * 3));
      stage.dot(Math.round(x + dx + (t > 0 ? (noise(i * 4.3) - 0.5) * Math.min(t, 420) * 0.035 : age > 130 ? (Math.floor(age / 40) % 2) : 0)), Math.round(y), t > 0 ? fade(RED, 0.75) : age > 130 ? RED : WHITE);
    }
    if (age > 640) write(stage, text, startOf(text, textWidth(text, 2) <= SCREEN_W - LEFT ? 2 : 1), 5, Math.floor(age / 160) % 3 ? RED : WHITE, textWidth(text, 2) <= SCREEN_W - LEFT ? 2 : 1);
    stage.pit('weint', 0, Math.floor(age / 160));
  },
  // Die Zahl steht in Flammen.
  flammen: (stage, age, _u, { text }) => {
    for (let x = LEFT; x < SCREEN_W; x += 1) {
      const tall = (6 + 5 * Math.sin(x * 0.55 + age / 90) + 5 * Math.sin(x * 0.23 - age / 140) + 5 * noise(x + Math.floor(age / 70) * 31)) * clamp(age / 260) * (1 - Math.abs(x - MID) / 70);
      for (let k = 0; k < tall; k += 1) stage.dot(x, 25 - k, k > tall * 0.72 ? fade(RED, 0.8) : k > tall * 0.36 ? [255, 122, 24] : GOLD);
    }
    const x = startOf(text, 2);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) write(stage, text, x + dx, 5 + dy, [0, 0, 0], 2);
    write(stage, text, x, 5, WHITE, 2);
    stage.pit('jubel', 0, Math.floor(age / 110));
  },
  // Pokal im Strahlenkranz und Konfetti.
  pokal: (stage, age, u, { text, colour }) => {
    const [cx, cy] = [38, 12];
    for (let y = 0; y < SCREEN_H; y += 1) for (let x = LEFT; x < 52; x += 1) {
      const a = Math.atan2(y - cy, x - cx) + age / 900;
      if (Math.floor((a / Math.PI) * 6 + 24) % 2) stage.dot(x, y, fade(AMBER, 0.24));
    }
    confetti(stage, age);
    draw(stage, CUP, cx - 5, Math.round(26 - bounce(clamp(age / 450)) * 19));
    if (Math.floor(age / 260) % 3 === 0) draw(stage, '.w. www .w.', cx + 1, 6);
    title(stage, text, 6, Math.floor(age / 220) % 4 ? colour : WHITE, u, 53);
    stage.pit('jubel', 0, Math.floor(age / 100), Math.floor(age / 180) % 2);
  },
  vorhang: (stage, age, u, { text, colour }) => {
    title(stage, text, 6, colour, u);
    const open = clamp((age - 180) / 620) ** 2 * 44;
    for (let x = LEFT; x < SCREEN_W; x += 1) if (Math.abs(x - MID) > open) for (let y = 0; y < SCREEN_H; y += 1) stage.dot(x, y, y < 3 ? GOLD : fade(RED, 0.45 + 0.4 * Math.abs(Math.sin((x + open * Math.sign(x - MID)) * 0.7))));
    stage.pit('zeigt', 0, Math.floor(age / 160));
  },
  // Wer dran ist, wird angeliefert: als Fracht, vom Himmel oder von Pit persönlich.
  laster: (stage, age, u, { text, colour }) => {
    const name = letters(text).slice(0, 8).join('');
    const wide = textWidth(name) + 6;
    const goal = Math.round((SCREEN_W - wide - 10) / 2) + 6;
    const x = Math.round(u < 0.75 ? SCREEN_W - (SCREEN_W - goal) * (1 - (1 - clamp(u / 0.4)) ** 3) : goal - ((u - 0.75) / 0.25) ** 2 * (goal + wide + 14));
    for (let k = 0; k < SCREEN_W; k += 1) stage.dot(k, 25, (k + Math.floor(age / 24)) % 12 < 6 && u < 0.4 ? AMBER : DIM);
    draw(stage, TRUCK, x, 16, true);
    for (let i = 0; i < wide; i += 1) for (let j = 0; j < 14; j += 1) stage.dot(x + 9 + i, 8 + j, i === 0 || j === 0 || i === wide - 1 || j === 13 ? WHITE : fade(colour, 0.34));
    write(stage, name, x + 12, 12, WHITE);
    for (const w of [13, wide]) draw(stage, '.ll. llll llll .ll.', x + w, 21);
    if (u > 0.75) for (let i = 0; i < 5; i += 1) stage.dot(x + wide + 12 + i * 2, 22 - ((i + Math.floor(age / 60)) % 4), [150, 160, 190]);
  },
  ufo: (stage, age, u, { text, colour }) => {
    const x = Math.round(MID - 8 + (u < 0.25 ? (1 - u / 0.25) * 70 : u > 0.85 ? -((u - 0.85) / 0.15) * 90 : Math.sin(age / 240) * 2));
    draw(stage, UFO, x, 0);
    if (u > 0.25 && u < 0.85) for (let y = 5; y < SCREEN_H; y += 1) for (let k = -(y * 1.6); k <= y * 1.6; k += 1) if ((Math.round(k) + y + Math.floor(age / 60)) % 3 === 0) stage.dot(Math.round(x + 8 + k), y, fade(MINT, 0.28));
    if (u > 0.3) for (const [i, [dx, dy]] of pointsOf(text.slice(0, 13), 1).entries()) if (noise(i) < (u - 0.3) * 5) stage.dot(startOf(text.slice(0, 13), 1) + dx, 14 + dy, colour);
    stage.pit('staunt', 0, Math.floor(age / 130));
  },
  schieber: (stage, age, u, { text, colour }) => {
    const size = textWidth(text, 2) <= 80 ? 2 : 1;
    const goal = Math.round((SCREEN_W - textWidth(text, size) + 24) / 2);
    const x = Math.round(-textWidth(text, size) + (goal + textWidth(text, size)) * clamp(u / 0.55));
    write(stage, text, x, size === 2 ? 7 : 11, colour, size);
    // Pit schiebt von hinten und wischt sich danach die Stirn.
    stage.pit(u < 0.55 ? 'zeigt' : 'jubel', Math.min(x - 25, 6), Math.floor(age / (u < 0.55 ? 70 : 130)));
  },
  // Der Ausweg als Fahrplan.
  weg: (stage, age, _u, { text, extra = '' }) => {
    write(stage, text, startOf(text, 1), 1, AMBER);
    const stops = extra.split(' ').filter(Boolean);
    const wide = stops.map((stop) => textWidth(stop) + 6);
    let x = Math.round(MID - (wide.reduce((sum, w) => sum + w, 0) + (stops.length - 1) * 5) / 2);
    const now = Math.floor(age / 420) % (stops.length + 1);
    stops.forEach((stop, i) => {
      const last = i === stops.length - 1;
      const colour: Dot = last ? GOLD : MINT;
      const lit = i === now || now === stops.length;
      for (let i2 = 0; i2 < wide[i]; i2 += 1) for (let j = 0; j < 13; j += 1) if (lit || i2 === 0 || j === 0 || i2 === wide[i] - 1 || j === 12) stage.dot(x + i2, 11 + j, lit ? colour : fade(colour, 0.5));
      write(stage, stop, x + 3, 14, lit ? [16, 10, 24] : colour);
      x += wide[i];
      if (!last) for (let k = 0; k < 3; k += 1) stage.dot(x + 1 + k, 17, Math.floor(age / 100) % 3 === k ? WHITE : DIM);
      x += 5;
    });
    stage.pit('zeigt', 0, Math.floor(age / 200));
  },
  // Herzschlag vor dem Matchdart.
  puls: (stage, age, _u, { text }) => {
    write(stage, text, LEFT, 1, Math.floor(age / 210) % 2 ? RED : WHITE);
    const head = (age * 0.075) % (SCREEN_W - LEFT);
    for (let i = 0; i < SCREEN_W - LEFT; i += 1) {
      const old = (head - i + SCREEN_W - LEFT) % (SCREEN_W - LEFT);
      if (old > 73) continue;
      const [a, b] = [HEARTBEAT[i % 28] ?? 19, HEARTBEAT[(i + 1) % 28] ?? 19];
      // Steile Flanken werden senkrecht gefüllt, sonst zerfällt die Kurve.
      for (let y = Math.min(a, b); y <= Math.max(a, b); y += 1) if (y === a || y !== b) stage.dot(LEFT + i, y, old < 2 ? WHITE : fade(RED, 1 - old / 84));
    }
    const thump = Math.floor(age / 210) % 2;
    draw(stage, HEART, 104, 1 + thump);
    stage.pit('staunt', 0, Math.floor(age / 105));
  },
  schnecke: (stage, age, _u, { text }) => {
    title(stage, text, 1, AMBER, 0);
    const x = LEFT + age * 0.016;
    for (let k = LEFT; k < x; k += 1) stage.dot(k, 25, fade(MINT, noise(k + Math.floor(age / 300)) < 0.3 ? 0.9 : 0.35));
    draw(stage, SNAIL, x + Math.floor(age / 260) % 2, 17);
    stage.pit('schlaeft', 0, Math.floor(age / 300));
  },
  fruehstueck: (stage, age, _u, { text }) => {
    write(stage, text, startOf(text, 1), 1, GOLD);
    draw(stage, EGG, 34, 17 - (age < 500 ? Math.sin((age / 500) * Math.PI) * 9 : 0));
    for (let i = 0; i < 20; i += 1) stage.dot(31 + i, 24, [150, 160, 190]);
    draw(stage, 'wwwwwww.. whhhhhwww whhhhhw.w wwwwwwwww .wwwww...', 60, 18);
    for (let i = 0; i < 6; i += 1) stage.dot(Math.round(63 + Math.sin(age / 180 + i) * 2 + (i % 2) * 2), 16 - ((i * 2 + Math.floor(age / 110)) % 7), [150, 160, 190]);
    draw(stage, '.hhhhhh. hggggggh haaaaaah haaaaaah', 82, 19);
    stage.pit('jubel', 0, Math.floor(age / 200));
  },
  schnaps: (stage, age, _u, { text }) => {
    write(stage, text, startOf(text, 1), 1, GOLD);
    const near = Math.abs(Math.sin(age / 330));
    draw(stage, GLASS, 62 - near * 11, 14 - near);
    draw(stage, GLASS, 72 + near * 11, 14 - near);
    if (near < 0.35) for (let i = 0; i < 9; i += 1) stage.dot(Math.round(69 + Math.cos(i * 0.7) * (3 + (0.35 - near) * 22)), Math.round(13 - Math.abs(Math.sin(i * 0.7)) * (2 + (0.35 - near) * 14)), i % 2 ? WHITE : GOLD);
    stage.pit('frech', 0, Math.floor(age / 160));
  },
  // Wettlauf aller am Tisch bis zur Ziellinie.
  rennen: (stage, age, _u, { runners = [] }) => {
    const lane = Math.floor(SCREEN_H / Math.max(runners.length, 1));
    for (let y = 0; y < SCREEN_H; y += 1) for (const x of [108, 109, 110, 111]) if ((Math.floor(x / 2) + Math.floor(y / 2)) % 2) stage.dot(x, y, WHITE);
    runners.forEach(({ name, share, colour }, i) => {
      const y = i * lane + Math.floor((lane - 6) / 2);
      const way = 24 + (107 - 24 - 6) * clamp(share) * (1 - (1 - clamp(age / 900)) ** 3);
      // Zu viert ist es eng, da genügt der Anfangsbuchstabe, versetzt untereinander.
      write(stage, letters(name).slice(0, lane < 8 ? 1 : 3).join(''), lane < 8 && i % 2 ? 11 : 2, y, colour);
      for (let x = 22; x < 107; x += 1) stage.dot(x, y + 6, x < way ? fade(colour, 0.55) : x % 4 === 0 ? DIM : [0, 0, 0]);
      const step = age < 900 ? Math.floor(age / 70) % 2 : 0;
      draw(tint(stage, colour), step ? '..ww. ..ww. wwww. ..www .w..w w....' : '..ww. ..ww. .wwww ..ww. ..w.w ..w.w', way, y - 1);
    });
  }
};

const BALL = (t: number, span: number): number => Math.abs((((t % (span * 2)) + span * 2) % (span * 2)) - span);

/** Schlangenbahn über die ganze Anzeige, Zeile für Zeile. */
const snakeAt = (n: number): readonly [number, number] => {
  const row = Math.floor(n / 26) % 4;
  const col = n % 26;
  return [LEFT + 3 + (row % 2 ? 25 - col : col) * 3, 6 + row * 5];
};

/** Kurze Filme, während jemand lange überlegt oder niemand spielt. Alle enden ohne harten Schnitt, weil sie nur Unfug sind. */
export const FILMS: Record<FilmId, (stage: Stage, age: number) => void> = {
  pong: (stage, age) => {
    const x = LEFT + 3 + BALL(age * 0.055, 76);
    const y = 1 + BALL(age * 0.031, 23);
    for (let k = 0; k < SCREEN_H; k += 3) stage.dot(70, k, DIM);
    for (let k = 0; k < 7; k += 1) {
      stage.dot(LEFT, Math.round(clamp(y - 3, 0, 19)) + k, MINT);
      stage.dot(110, Math.round(clamp(y - 3 + Math.sin(age / 500) * 3, 0, 19)) + k, PINK);
    }
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) stage.dot(Math.round(x) + dx, Math.round(y) + dy, WHITE);
    stage.pit('zeigt', 0, Math.floor(age / 160));
  },
  schlange: (stage, age) => {
    const head = Math.floor(age / 85);
    const food = (Math.floor(head / 13) + 1) * 13;
    const [fx, fy] = snakeAt(food);
    draw(stage, 'rr rr', fx, fy);
    const long = 5 + Math.floor(head / 13);
    for (let k = 0; k < Math.min(long, 26); k += 1) if (head - k >= 0) draw(stage, k === 0 ? 'ww ww' : 'nn nn', ...snakeAt(head - k));
    stage.pit('staunt', 0, Math.floor(age / 200));
  },
  // Ein gelber Vielfraß räumt die Anzeige leer, ein Gespenst hinterher.
  mampf: (stage, age) => {
    const x = LEFT - 12 + age * 0.026;
    for (let k = LEFT + 4; k < SCREEN_W; k += 8) if (k > x + 4) for (const d of [0, 1]) { stage.dot(k + d, 13, WHITE); stage.dot(k + d, 14, WHITE); }
    const open = Math.abs(Math.sin(age / 90)) * 0.9;
    for (let j = -6; j <= 6; j += 1) for (let i = -6; i <= 6; i += 1) if (Math.hypot(i, j) < 6.4 && Math.abs(Math.atan2(j, i)) > open && x + i > LEFT) stage.dot(Math.round(x + i), 13 + j, j === -3 && i === 1 ? [30, 22, 40] : GOLD);
    const g = Math.round(x - 20);
    for (let j = 0; j < 11; j += 1) for (let i = 0; i < 9; i += 1) {
      const head = j < 4 ? Math.hypot(i - 4, j - 4) < 4.6 : j < 10 || (i + Math.floor(age / 120)) % 3 > 0;
      const eye = j > 2 && j < 6 && (i === 2 || i === 3 || i === 6 || i === 7);
      if (head && g + i > LEFT) stage.dot(g + i, 8 + j, eye ? (j === 4 && (i === 3 || i === 7) ? [30, 40, 160] : WHITE) : PINK);
    }
    stage.pit('frech', 0, Math.floor(age / 170));
  },
  aquarium: (stage, age) => {
    for (let x = LEFT; x < SCREEN_W; x += 1) {
      stage.dot(x, Math.round(1 + Math.sin(x * 0.3 + age / 300)), fade(BLUE, 0.7));
      stage.dot(x, 25, [176, 122, 52]);
    }
    for (const [i, x] of [34, 58, 96].entries()) for (let k = 0; k < 9 + i * 2; k += 1) stage.dot(Math.round(x + Math.sin(k * 0.6 + age / 400 + i) * 1.4), 24 - k, fade(GREEN, 0.7));
    for (let i = 0; i < 3; i += 1) {
      const way = 100;
      const at = (age * (0.012 + i * 0.006) + i * 41) % way;
      const x = i % 2 ? SCREEN_W - at : LEFT - 7 + at;
      const y = 5 + i * 6 + Math.sin(age / 500 + i * 2) * 1.5;
      FISH[Math.floor(age / 160 + i) % 2].split(' ').forEach((row, j) => [...row].forEach((cell, k) => {
        const px = Math.round(x) + (i % 2 ? k : 6 - k);
        if (cell !== '.' && px >= LEFT) stage.dot(px, Math.round(y) + j, cell === 'w' ? WHITE : [AMBER, PINK, MINT][i]);
      }));
    }
    for (let i = 0; i < 7; i += 1) stage.dot(Math.round(46 + i * 9 + Math.sin(age / 260 + i) * 1.5), 24 - Math.floor((age * 0.011 + i * 7) % 22), [120, 200, 255]);
    stage.pit('staunt', 0, Math.floor(age / 260));
  },
  warp: (stage, age) => {
    for (let i = 0; i < 46; i += 1) {
      const u = (noise(i * 3.3) + age * 0.00035 * (1 + noise(i))) % 1;
      const a = noise(i * 9.7) * Math.PI * 2;
      for (let k = 0; k < 1 + u * 5; k += 1) {
        const r = u * u * 62 + k;
        const x = Math.round(MID + Math.cos(a) * r);
        if (x >= LEFT) stage.dot(x, Math.round(13 + Math.sin(a) * r * 0.7), fade(i % 5 ? WHITE : BLUE, 0.25 + u * 0.75));
      }
    }
    draw(stage, '...ww... ..wllw.. .wllllw. rwwwwwwr r.a..a.r', MID - 4 + Math.sin(age / 400) * 9, 17 + Math.sin(age / 300) * 2);
    stage.pit('jubel', 0, Math.floor(age / 220));
  },
  disco: (stage, age) => {
    for (let i = 0; i < 14; i += 1) {
      const tall = 2 + Math.abs(Math.sin(age / 210 + i * 1.3) + Math.sin(age / 137 + i * 0.6)) * 11;
      for (let k = 0; k < tall; k += 1) for (let d = 0; d < 4; d += 1) if (k % 2 === 0) stage.dot(LEFT + 1 + i * 6 + d, 25 - k, k > 18 ? RED : k > 11 ? GOLD : GREEN);
    }
    stage.pit('jubel', 0, Math.floor(age / 105), Math.floor(age / 210) % 2);
  },
  // Pit angelt. Es beißt immer der alte Stiefel.
  angeln: (stage, age) => {
    for (let x = 40; x < SCREEN_W; x += 1) for (let y = 16; y < SCREEN_H; y += 1) if (y > 16 || Math.sin(x * 0.4 + age / 220) > 0) stage.dot(x, y, fade(BLUE, 0.3 + (y === 17 ? 0.3 : 0)));
    const pull = clamp((age - 2600) / 700);
    for (let k = 0; k < 42; k += 1) stage.dot(23 + k, Math.round(13 - Math.sin((k / 42) * 1.5) * 11), [176, 122, 52]);
    const end = 19 - pull * 12 + (age > 2200 && pull === 0 ? Math.floor(age / 80) % 2 * 2 : 0);
    for (let y = 2; y < end; y += 1) stage.dot(65, y, [150, 160, 190]);
    if (pull > 0) draw(stage, 'hhhh. hhhh. hhhh. hhhhhh hhhhhh', 62, end);
    else draw(stage, 'rr ww', 65, end - 2);
    draw(stage, FISH[Math.floor(age / 180) % 2], 78 + ((age * 0.012) % 26), 20);
    if (age > 3300) write(stage, '?!', 74, 3, WHITE);
    stage.pit(pull > 0 ? 'staunt' : 'ruhe', 0, Math.floor(age / 220));
  },
  mond: (stage, age) => {
    for (let i = 0; i < 24; i += 1) if (noise(i + Math.floor(age / 500 + i) * 0.01) > 0.2) stage.dot(LEFT + Math.floor(noise(i * 2.9) * 85), Math.floor(noise(i * 6.1) * 15), fade(WHITE, 0.3 + 0.7 * Math.abs(Math.sin(age / 700 + i))));
    for (let y = -7; y <= 7; y += 1) for (let x = -7; x <= 7; x += 1) if (Math.hypot(x, y) < 7.4 && Math.hypot(x - 4, y + 2) > 6.2) stage.dot(96 + x, 9 + y, [255, 236, 160]);
    for (let i = 0; i < 9; i += 1) {
      const tall = 5 + Math.floor(noise(i * 4.4) * 9);
      for (let x = 0; x < 8; x += 1) for (let y = 0; y < tall; y += 1) stage.dot(LEFT + i * 9 + x, 25 - y, y % 3 === 1 && x % 3 === 1 && noise(i * 31 + x * 7 + y * 3 + Math.floor(age / 1700)) > 0.45 ? GOLD : [34, 38, 74]);
    }
    const z = Math.floor(age / 600) % 3;
    write(stage, 'Z', 24 + z * 4, 8 - z * 3, fade(WHITE, 0.9 - z * 0.25));
    stage.pit('schlaeft', 0, Math.floor(age / 420));
  }
};
