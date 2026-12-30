import { DART, WELL_H, WELL_W, type Blocksturz, type Stone } from '../../game/arcade/blocksturz';
import type { Ink, Pen } from './pen';
import { pixelsText } from '../texts/pixels';

const t = pixelsText.block;

const S = 10;
const LEFT = 6;
const TOP = 8;
export const BLOCK_W = LEFT + WELL_W * S + 50;
export const BLOCK_H = TOP + WELL_H * S + 6;
/** Grundfarbe, Licht und Schatten je Stein. */
const TONES: readonly (readonly [Ink | string, Ink | string, Ink | string])[] = [
  ['#ffd23d', '#fff3a8', '#b57a12'], ['#35c8ff', '#b4f0ff', '#1467a8'], ['#4be06b', '#c4ffc9', '#167a3c'], ['#ff5a4e', '#ffc0ac', '#8f1c38'], ['#a565ff', '#e2c8ff', '#4d1f94'], ['#ff8f2e', '#ffd9a0', '#9c4210'], ['#ff5fc4', '#ffd0f0', '#8f1f6c']
];

const block = (pen: Pen, x: number, y: number, kind: number, bull: boolean): void => {
  const [base, light, dark] = TONES[kind];
  pen.rect(x, y, S, S, dark);
  pen.rect(x, y, S - 1, S - 1, light);
  pen.rect(x + 1, y + 1, S - 2, S - 2, base);
  if (!bull) {
    pen.rect(x + 2, y + 2, 2, 1, light);
    return;
  }
  pen.disc(x + 4.5, y + 4.5, 3.4, 3.4, 'u');
  pen.disc(x + 4.5, y + 4.5, 2, 2, 'N');
  pen.rect(x + 4, y + 4, 2, 2, 'r');
};

const stoneAt = (pen: Pen, { cells, kind, bull }: Stone, x: number, y: number): void => cells.forEach(([dx, dy], i) => block(pen, x + dx * S, y + dy * S, kind, i === bull));

const back = (pen: Pen): void => {
  pen.dither(['k', '#141238', '#26185a', '#4a1f6e'], (x, y) => 0.1 + (y / pen.h) * 0.6 + 0.14 * Math.sin(x * 0.08) * Math.sin(y * 0.05));
  // Skyline aus Türmen, die schon einmal umgefallen sind
  for (let i = 0; i < 12; i += 1) {
    const [x, tall] = [i * 14 - 4, 24 + ((i * 29) % 46)];
    pen.rect(x, pen.h - tall, 12, tall, i % 2 ? '#120f2c' : '#181338');
    for (let k = 0; k < tall / 7; k += 1) for (const dx of [2, 7]) if ((i * 5 + k * 3 + dx) % 4) pen.rect(x + dx, pen.h - tall + 3 + k * 7, 2, 3, (i + k) % 3 ? '#ffcf6b' : '#5fd0ff');
  }
  pen.rect(LEFT - 3, TOP - 3, WELL_W * S + 6, WELL_H * S + 6, 'c');
  pen.rect(LEFT - 2, TOP - 2, WELL_W * S + 4, WELL_H * S + 4, 'B');
  pen.rect(LEFT, TOP, WELL_W * S, WELL_H * S, '#0a0920');
  for (let x = 0; x < WELL_W; x += 1) for (let y = 0; y < WELL_H; y += 1) pen.rect(LEFT + x * S, TOP + y * S, S - 1, S - 1, (x + y) % 2 ? '#100e2a' : '#0d0b24');
};

export const paintBlocksturz = (pen: Pen, game: Blocksturz): void => {
  const { time, stone, next, clearing, dart } = game;
  pen.ink.drawImage(pen.plate('schacht', back), 0, 0);
  game.well.forEach((row, y) => row.forEach((one, x) => one && block(pen, LEFT + x * S, TOP + y * S, one.kind, one.bull)));
  if (clearing) {
    // Die Reihe leuchtet von der Mitte aus auf.
    const half = Math.min(1, clearing.t / 14) * WELL_W * S * 0.5;
    for (const y of clearing.rows) pen.rect(LEFT + (WELL_W * S) / 2 - half, TOP + y * S, half * 2, S, clearing.t % 6 < 3 ? 'w' : 'y');
  } else if (!dart && !game.over) {
    pen.ink.save();
    pen.ink.beginPath();
    pen.ink.rect(LEFT, TOP, WELL_W * S, WELL_H * S);
    pen.ink.clip();
    const { shadow } = game;
    for (const [dx, dy] of stone.cells) {
      const [x, y] = [LEFT + (stone.x + dx) * S, TOP + (shadow + dy) * S];
      pen.rect(x + 1, y + 1, S - 2, S - 2, 'rgba(255,255,255,0.16)');
    }
    stoneAt(pen, stone, LEFT + stone.x * S, TOP + stone.y * S);
    pen.ink.restore();
  }
  const side = LEFT + WELL_W * S + 6;
  const box = (y: number, h: number): void => {
    pen.rect(side - 1, y - 1, 44, h + 2, 'v');
    pen.rect(side, y, 42, h, '#0d0b24');
  };
  box(TOP - 1, 46);
  pen.text(t.next, side + 21, TOP + 2, 'l', { align: 'center' });
  stoneAt(pen, next, side + 16, TOP + 13);
  box(62, 24);
  pen.text(t.points, side + 21, 65, 'l', { align: 'center' });
  pen.text(String(game.score), side + 21, 75, 'w', { align: 'center' });
  box(92, 24);
  pen.text(t.rows, side + 21, 95, 'l', { align: 'center' });
  pen.text(String(game.lines), side + 21, 105, 'c', { align: 'center' });
  box(122, 24);
  pen.text(t.level, side + 21, 125, 'l', { align: 'center' });
  pen.text(String(game.level), side + 21, 135, 'y', { align: 'center' });
  if (!dart) return;
  // Bonuswurf auf die Leiste
  const [x, y, w] = [8, 74, pen.w - 16];
  pen.rect(x - 4, y - 24, w + 8, 62, 'y');
  pen.rect(x - 3, y - 23, w + 6, 60, 'K');
  pen.text(dart.bulls > 1 ? `${t.bonus} ${dart.bulls}×` : t.bonus, pen.w / 2, y - 18, 'y', { align: 'center', shadow: true });
  for (const [share, ink] of [[1, 'k'], [0.62, 'u'], [0.3, 'r'], [0.09, 'y']] as const) pen.rect(pen.w / 2 - (w / 2) * share, y, w * share, 14, ink);
  const at = pen.w / 2 + (game.pointer * w) / 2;
  pen.rect(at - 1, y - 6, 2, 26, dart.at === null || time % 8 < 4 ? 'w' : 'c');
  pen.rect(at - 3, y - 9, 6, 4, 'c');
  if (dart.at !== null) pen.text(`×${dart.factor}`, pen.w / 2, y + 20, dart.factor >= 5 ? 'y' : 'w', { size: 2, align: 'center', shadow: true });
  else pen.text(t.now, pen.w / 2, y + 23, dart.t % DART.span < 10 ? 'w' : 'l', { align: 'center' });
};
