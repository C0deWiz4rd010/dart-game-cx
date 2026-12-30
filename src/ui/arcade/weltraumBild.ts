import { art, twin, type Pen } from './pen';
import { H, SHIP_Y, W, type Foe, type GiftKind, type Weltraum } from '../../game/arcade/weltraum';
import { pixelsText } from '../texts/pixels';

const SHIP = twin('......w ......c .....wc .....wc ....lwc ....lwb r...lwb w..llwb w.lllww wlllglw lllrgll ll.rr.g l......');
const FOES: Record<Foe['kind'], readonly [ReturnType<typeof art>, ReturnType<typeof art>]> = {
  qualle: [twin('...ppp .ppppp pppppw ppwkpp ppwwpp pppppp PPpPPp .p..p. .p...p p....p'), twin('...ppp .ppppp pppppw ppwkpp ppwwpp pppppp PPpPPp ..p.p. .p..p. .p...p')],
  krabbe: [twin('o..... oo...o .o.ooo .oowko ooowwo oooooo o.oRRR o.o.o. ..o..o'), twin('...... o....o oo.ooo oowwko ooowwo oooooo ..oRRR .o.o.. o...o.')],
  auge: [twin('.....vv b..vvww bbvwwww .bvwwcc bbvwcck .bvwwcc b.vvwww ....vvw .....vv'), twin('.....vv ...vvww .bvwwww bbvwwcc .bvwcck b.vwwcc ...vvww ....vvw .....vv')]
};
const GIFTS: Record<GiftKind, ReturnType<typeof art>> = {
  doppel: art('.yyyyyyy. yoooooooy yoowowooy yoowowooy yoowowooy yoowowooy yoowowooy yoooooooy .yyyyyyy.'),
  schild: twin('.cccc cbbbb cbwww cbwbb cbwbb cbwbb cbbwb cbbbw .cccc'),
  bombe: twin('.rrrr rRRRR rRRww rRwww rRwww rRwww rRRww rRRRR .rrrr')
};
const LIFE = twin('...w ..lc .llc llrl l...');
const FIRE = ['w', 'y', 'o', 'r', 'R'] as const;

/** Sterne auf drei Ebenen, immer an denselben Stellen. */
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 67.3) % W, y: (i * 131.7) % H, deep: (i % 3) + 1 }));

const queen = (pen: Pen, { boss, time }: Weltraum): void => {
  if (!boss) return;
  const { x, y, hit, hp, max } = boss;
  const angry = hp < max / 2;
  for (let i = -3; i <= 3; i += 1) {
    const sway = Math.sin(time * 0.09 + i) * 3;
    pen.limb(x + i * 5, y + 8, x + i * 6 + sway, y + 17 + (i % 2 ? 4 : 0), 1, i % 2 ? 'P' : 'p');
  }
  pen.disc(x, y, 21, 12, hit ? 'w' : 'V');
  pen.disc(x, y - 1, 19, 10, hit ? 'w' : angry ? 'r' : 'v');
  if (!hit) pen.disc(x - 6, y - 6, 7, 2, angry ? 'o' : 'p');
  for (const side of [-1, 1]) {
    pen.disc(x + side * 8, y, 4, 4, 'w');
    pen.disc(x + side * 8 + Math.sin(time * 0.05) * 1.5, y + 1, 1.6, 2, 'k');
    // Böse Brauen
    pen.limb(x + side * 4, y - 3, x + side * 12, y - (angry ? 7 : 5), 0.6, 'V');
  }
  pen.rect(x - 5, y + 7, 11, 2, 'k');
  for (const dx of [-4, 0, 4]) pen.rect(x + dx - 1, y + 7, 2, 1, 'w');
  for (const [dx, tall] of [[-8, 4], [0, 7], [8, 4]]) {
    pen.rect(x + dx - 1, y - 11 - tall, 3, tall + 2, 'y');
    pen.rect(x + dx, y - 12 - tall, 1, 1, 'r');
  }
  pen.rect(x - 9, y - 12, 19, 3, 'y');
  pen.rect(28, 13, 104, 3, 'G');
  pen.rect(28, 13, Math.round((104 * hp) / max), 3, angry ? 'r' : 'p');
};

export const paintWeltraum = (pen: Pen, game: Weltraum): void => {
  const { time, ship, level } = game;
  const tone = (Math.floor((level - 1) / 2) % 3) as 0 | 1 | 2;
  const clouds = [['k', 'K', 'B', 'V'], ['k', '#101a38', '#0f3d5c', '#12665f'], ['k', '#241026', '#571a3c', '#8a2f2f']][tone];
  const back = pen.plate(`nebel${tone}`, (one) => one.dither(clouds, (x, y) => 0.32 + 0.3 * Math.sin(x * 0.035 + Math.sin(y * 0.05) * 1.4) * Math.cos(y * 0.028 + tone) + 0.12 * Math.sin((x + y) * 0.11)), W, H);
  const slide = Math.floor(time * 0.08) % H;
  pen.ink.drawImage(back, 0, slide);
  pen.ink.drawImage(back, 0, slide - H);
  for (const { x, y, deep } of STARS) {
    const at = (y + time * 0.16 * deep) % H;
    pen.rect(x, at, 1, deep === 3 ? 2 : 1, deep === 3 ? 'w' : deep === 2 ? 'l' : 'g');
  }
  queen(pen, game);
  for (const foe of game.foes) if (foe.t >= 0 || foe.mode !== 'enter') pen.sprite(FOES[foe.kind][Math.floor((time + foe.col * 5) / 18) % 2], foe.x, foe.y);
  for (const { x, y } of game.shots) {
    pen.rect(x, y - 4, 1, 7, 'c');
    pen.rect(x, y - 4, 1, 3, 'w');
  }
  for (const { x, y } of game.bombs) {
    pen.disc(x, y, 2, 2, Math.floor(time / 4) % 2 ? 'r' : 'o');
    pen.rect(x, y, 1, 1, 'w');
  }
  for (const { kind, x, y } of game.gifts) pen.sprite(GIFTS[kind], x, y + Math.sin(time * 0.1));
  if (!game.over && (ship.safe === 0 || Math.floor(time / 4) % 2)) {
    const flame = 2 + (Math.floor(time / 3) % 3);
    pen.rect(ship.x - 1, SHIP_Y + 6, 3, flame, 'o');
    pen.rect(ship.x, SHIP_Y + 6, 1, flame + 2, 'y');
    pen.sprite(SHIP, ship.x, SHIP_Y);
    if (ship.doppel > 0) for (const side of [-5, 5]) pen.rect(ship.x + side, SHIP_Y - 7, 1, 3, 'y');
    if (ship.schild) {
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2 + time * 0.05;
        pen.rect(ship.x + Math.cos(a) * 11, SHIP_Y + Math.sin(a) * 11, 1, 1, i % 2 ? 'c' : 'w');
      }
    }
  }
  for (const { x, y, t, big } of game.blasts) {
    const [life, count, reach] = big ? [40, 22, 26] : [22, 11, 12];
    const u = t / life;
    if (t < 4) pen.disc(x, y, big ? 11 : 6, big ? 11 : 6, 'w');
    for (let i = 0; i < count; i += 1) {
      const a = i * 2.4;
      const r = reach * (1 - (1 - u) ** 2) * (0.5 + ((i * 37) % 10) / 18);
      const size = u < 0.5 ? 2 : 1;
      pen.rect(x + Math.cos(a) * r, y + Math.sin(a) * r, size, size, FIRE[Math.min(Math.floor(u * 5 + (i % 2) * 0.6), 4)]);
    }
  }
  pen.text(String(game.score).padStart(6, '0'), 3, 3, 'w', { shadow: true });
  if (game.factor > 1) pen.text(`×${game.factor}`, W / 2, 3, 'y', { align: 'center', shadow: true });
  for (let i = 0; i < Math.min(game.lives ?? 0, 6); i += 1) pen.sprite(LIFE, W - 7 - i * 9, 6);
  if (game.foes.length > 0 && time % 6 < 5 && game.foes.every(({ t, mode }) => mode === 'enter' && t < 30)) pen.text(game.boss ? pixelsText.space.boss : pixelsText.space.wave(level), W / 2, 96, game.boss ? 'r' : 'c', { size: 2, align: 'center', shadow: true });
};
