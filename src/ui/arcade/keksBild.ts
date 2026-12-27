import { COLS, HOLE, KITCHEN, ROWS, isWall, placeOf, type Gadget, type GadgetKind, type Keksklau } from '../../game/arcade/keksklau';
import { art, twin, type Art, type Pen } from './pen';

export const CELL = 8;
/** Über der Küche steht die Punktzahl. */
export const TOP = 14;
export const KEKS_W = COLS * CELL;
export const KEKS_H = TOP + ROWS * CELL + 2;

const MOUSE = [
  art('........ll.. .......lpl.. ....lllll... ..llllllll.. .lllllllkl.. .llllllllllp p.lllllllw.. p..ll..ll... .p.......... '),
  art('........ll.. .......lpl.. ....lllll... ..llllllll.. .lllllllkl.. .llllllllllp p.lllllllw.. .pl.ll..l... p........... ')
];
const GADGETS: Record<GadgetKind, readonly [Art, Art]> = {
  toaster: [twin('..hhu. ..hhu. .rrrrr rrrrrr rrwwrr rrwkrr rrrrrr rRkkkk rRkwkw .g...g'), twin('...... ..hhu. .rrrrr rrrrrr rrwwrr rrwkrr rrrrrr rRkwkw rRkkkk g...g.')],
  mixer: [art('..vvvvvv.. .vvvvvvvv. .vwwvwwvv. .vwkvwkvv. .vvvvvvvv. ..vvvvvv.. ...l..l... ..lll.lll. ..l.l.l.l. ...l...l..'), art('..vvvvvv.. .vvvvvvvv. .vwwvwwvv. .vkwvkwvv. .vvvvvvvv. ..vvvvvv.. ...l..l... ...l..l... ..lll.lll. ...l...l..')],
  wecker: [twin('oo...y .oo.yy ..yyyy .yuuuu .yuwku .yuwwu yyuuuu .yuukk .yyuuu ..yyyy .y....'), twin('.oo..y oo..yy ..yyyy .yuuuu .yukwu .yuwwu yyuuuu .yukkk .yyuuu ..yyyy ..y...')],
  sauger: [art('.....ggg... ....g...g.. ...cccc..g. ..cccccc.g. .cwwcwwc.g. .cwkcwkc.g. .cccccccgg. cccccccccc. BBBBBBBBBB. .k......k..'), art('.....ggg... ....g...g.. ...cccc..g. ..cccccc.g. .cwwcwwc.g. .ckwckwc.g. .cccccccgg. cccccccccc. BBBBBBBBBB. ..k....k...')]
};
const MILK = art('.www. .bbb. ..w.. .www. wwwww wbbbw wwwww wwwww');
const HEART = art('.r.r. rrrrr rrrrr .rrr. ..r..');

const kitchen = (pen: Pen): void => {
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const [x, y] = [c * CELL, r * CELL];
      if (!isWall(c, r)) {
        pen.rect(x, y, CELL, CELL, (c + r) % 2 ? '#22305e' : '#1a254c');
        // Unter Schränken liegt Schatten.
        if (isWall(c, r - 1)) pen.rect(x, y, CELL, 2, '#111833');
        continue;
      }
      pen.rect(x, y, CELL, CELL, '#b56a35');
      pen.rect(x, y, CELL, 1, '#d98d4c');
      if (!isWall(c - 1, r)) pen.rect(x, y, 1, CELL, '#e2a05c');
      if (!isWall(c + 1, r)) pen.rect(x + CELL - 1, y, 1, CELL, '#7a4220');
      if ((c * 7 + r * 3) % 4 === 0) pen.rect(x + 2, y + 3, 4, 1, '#a35c2b');
      if (isWall(c, r + 1) || r === ROWS - 1) continue;
      // Vorderseite mit Griff
      pen.rect(x, y + 5, CELL, 3, '#6b3819');
      pen.rect(x + 3, y + 6, 2, 1, 'y');
    }
  }
  const [x, y] = [HOLE.c * CELL + 4, HOLE.r * CELL + 4];
  pen.disc(x, y, 4, 3.6, 'k');
  pen.rect(x - 4, y + 1, 9, 3, 'k');
};

const cookie = (pen: Pen, x: number, y: number): void => {
  pen.rect(x - 1, y - 2, 3, 5, '#d99a4a');
  pen.rect(x - 2, y - 1, 5, 3, '#d99a4a');
  pen.rect(x - 1, y - 1, 1, 1, 'H');
  pen.rect(x + 1, y, 1, 1, 'H');
};

const gadget = (pen: Pen, one: Gadget, x: number, y: number, time: number): void => {
  pen.disc(x, y + 4, 4, 1, '#0c1228');
  const shake = one.dizzy > 0 && one.dizzy < 70 ? Math.sin(time) : 0;
  pen.sprite(GADGETS[one.kind][Math.floor(time / 12) % 2], x + shake, y - 1, one.dizzy > 0 && Math.floor(time / 8) % 2 ? 'white' : 'plain');
  if (one.asleep) pen.text('Z', x + 3 + Math.sin(time * 0.08), y - 14, 'l');
  if (one.dizzy <= 0) return;
  for (let i = 0; i < 3; i += 1) {
    const a = time * 0.12 + i * 2.1;
    pen.rect(x + Math.cos(a) * 6, y - 8 + Math.sin(a) * 2, 1, 1, 'y');
  }
};

export const paintKeksklau = (pen: Pen, game: Keksklau): void => {
  const { time, mouse, sack } = game;
  pen.rect(0, 0, pen.w, pen.h, 'k');
  pen.ink.save();
  pen.ink.translate(0, TOP);
  pen.ink.drawImage(pen.plate('kueche', kitchen, KEKS_W, ROWS * CELL), 0, 0);
  KITCHEN.forEach((row, r) => [...row].forEach((_, c) => {
    const key = r * COLS + c;
    if (game.cookies.has(key)) cookie(pen, c * CELL + 4, r * CELL + 4);
    if (game.milk.has(key)) pen.sprite(MILK, c * CELL + 4, r * CELL + 4 + Math.sin(time * 0.08));
  }));
  const at = placeOf(mouse);
  const [mx, my] = [at.x * CELL + 4, at.y * CELL + 4];
  for (const one of game.gadgets) {
    const here = placeOf(one);
    gadget(pen, one, here.x * CELL + 4, here.y * CELL + 4, time);
  }
  if (!game.over && (game.safe === 0 || Math.floor(time / 5) % 2)) {
    if (sack > 0) {
      // Der Sack wächst mit der Beute.
      const big = 2 + sack * 0.32;
      pen.disc(mx - game.face * 5, my - 1, big, big, 'h');
      pen.disc(mx - game.face * 5 - 1, my - 2, big * 0.5, big * 0.5, '#b56a35');
    }
    if (game.milkLeft > 0 && Math.floor(time / 4) % 2) pen.disc(mx, my, 8, 7, 'rgba(53,214,255,0.45)');
    pen.sprite(MOUSE[mouse.dir.dc || mouse.dir.dr ? Math.floor(time / 6) % 2 : 0], mx, my - 1, game.face < 0 ? 'flip' : 'plain');
  }
  // Nachts brennt nur die Taschenlampe der Maus.
  pen.spot(mx, my, 38, 118, 0.72);
  if (game.banked) pen.text(`+${game.banked.points}`, HOLE.c * CELL + 4, HOLE.r * CELL - 8 - game.banked.t * 0.2, 'y', { align: 'center', shadow: true });
  pen.ink.restore();
  pen.text(String(game.score).padStart(6, '0'), 2, 3, 'w');
  for (let i = 0; i < Math.min(game.lives ?? 0, 6); i += 1) pen.sprite(HEART, pen.w - 5 - i * 7, 6);
  if (sack > 0) {
    cookie(pen, 56, 6);
    pen.text(`${sack}=${sack * sack * 10}`.replace('=', '·'), 62, 3, sack >= 12 ? 'r' : 'y');
  }
};
