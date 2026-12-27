import type { Faustkoenig, FighterId } from '../../game/arcade/faustkoenig';
import type { Ink, Pen } from './pen';

export const FAUST_W = 160;
export const FAUST_H = 190;

interface Body {
  skin: Ink | string;
  shade: Ink | string;
  shorts: Ink | string;
  glove: Ink | string;
  /** Breite der Schultern und Größe insgesamt. */
  wide: number;
  tall: number;
  name: string;
}
const BODIES: Record<FighterId, Body> = {
  nuss: { skin: '#e7b07e', shade: '#b97a4e', shorts: 'n', glove: 'r', wide: 17, tall: 0.88, name: 'KNACKNUSS' },
  beton: { skin: '#b9a08c', shade: '#7e6a5c', shorts: 'g', glove: 'b', wide: 27, tall: 1.06, name: 'BETON-BERTA' },
  haken: { skin: '#8d5a3a', shade: '#5f3823', shorts: 'v', glove: 'o', wide: 19, tall: 1.12, name: 'GRAF HAKEN' },
  koenig: { skin: '#f0c29a', shade: '#bb8a5e', shorts: 'r', glove: 'y', wide: 25, tall: 1.1, name: 'FAUSTKÖNIG' }
};

const ring = (pen: Pen): void => {
  pen.dither(['k', '#1b1236', '#3a1d5c'], (_, y) => (y < 92 ? 0.2 + y / 130 : 0));
  // Volle Ränge im Halbdunkel
  for (let row = 0; row < 7; row += 1) {
    for (let i = 0; i < 18; i += 1) {
      const [x, y] = [i * 9.4 + (row % 2) * 4.5, 30 + row * 8];
      pen.disc(x, y, 3, 3, ['#2a1c4a', '#33204f', '#241a45', '#3d2558'][(i * 3 + row * 5) % 4]);
      pen.rect(x - 4, y + 3, 9, 6, ['#1c1438', '#2b1838', '#16203c'][(i + row) % 3]);
    }
  }
  for (const x of [22, 80, 138]) {
    for (let k = 0; k < 40; k += 1) pen.rect(x - 4 - k * 0.5, 16 + k * 2, 8 + k, 1, 'rgba(255,240,190,0.07)');
    pen.rect(x - 5, 12, 10, 4, 'l');
    pen.rect(x - 3, 15, 6, 2, 'w');
  }
  // Ringboden mit Fluchtlinien
  pen.rect(0, 100, pen.w, 90, '#2c5fa8');
  for (let y = 100; y < 190; y += 1) if ((y * 7) % 11 < (y - 96) / 14) pen.rect(0, y, pen.w, 1, '#3772c4');
  pen.disc(80, 152, 58, 20, '#4a8ae0');
  pen.disc(80, 152, 53, 17, '#2c5fa8');
  pen.rect(0, 98, pen.w, 3, '#16305c');
  for (const [y, ink] of [[66, 'r'], [78, 'w'], [90, 'b']] as const) {
    pen.rect(0, y, pen.w, 2, ink);
    pen.rect(0, y + 2, pen.w, 1, 'rgba(0,0,0,0.4)');
  }
  for (const x of [4, 152]) {
    pen.rect(x, 56, 5, 46, 'l');
    pen.rect(x + 3, 56, 2, 46, 'g');
    pen.rect(x - 1, 60, 7, 34, 'R');
  }
};

const glove = (pen: Pen, x: number, y: number, r: number, ink: Ink | string): void => {
  pen.disc(x, y, r + 1, r + 1, 'k');
  pen.disc(x, y, r, r, ink);
  pen.disc(x - r * 0.35, y - r * 0.4, r * 0.35, r * 0.3, 'rgba(255,255,255,0.75)');
  pen.disc(x + r * 0.2, y + r * 0.6, r * 0.6, r * 0.25, 'rgba(0,0,0,0.25)');
};

const face = (pen: Pen, id: FighterId, x: number, y: number, r: number, game: Faustkoenig): void => {
  const { mood, t } = game.foe;
  const { skin, shade } = BODIES[id];
  const sick = mood === 'open' || mood === 'down';
  pen.disc(x, y, r + 1, r * 1.12 + 1, 'k');
  pen.disc(x, y, r, r * 1.12, skin);
  pen.disc(x, y + r * 0.62, r * 0.72, r * 0.42, shade);
  for (const side of [-1, 1]) pen.disc(x + side * (r + 0.5), y + 1, 2, 3, shade);
  for (const side of [-1, 1]) {
    const eye = x + side * r * 0.42;
    if (sick || mood === 'hurt') {
      pen.text('×', eye - 2, y - 5, 'k');
      continue;
    }
    pen.disc(eye, y - 2, 2.4, 2, 'w');
    // Beim Ausholen schaut er dahin, wohin er schlägt.
    const look = mood === 'tell' ? (game.foe.shown === 'links' ? -1 : game.foe.shown === 'rechts' ? 1 : 0) : 0;
    pen.rect(eye + look, y - 2, 2, 2, 'k');
    pen.limb(eye - side * 3, y - 4, eye + side * 3, y - (mood === 'tell' || mood === 'strike' ? 7 : 6), 0.6, 'H');
  }
  pen.disc(x, y + 1.5, 2, 1.6, shade);
  if (sick) pen.disc(x, y + r * 0.62, 3, 2, 'k');
  else if (mood === 'taunt') {
    pen.rect(x - 4, y + r * 0.55, 9, 3, 'k');
    pen.rect(x - 3, y + r * 0.55, 7, 1, 'w');
  } else pen.rect(x - 3, y + r * 0.62, 7, 1, 'k');
  if (id === 'nuss') {
    pen.disc(x, y - r * 0.9, r * 0.95, 4, 'h');
    pen.limb(x, y - r - 2, x + 3, y - r - 7, 1.4, 'h');
  } else if (id === 'beton') {
    for (const [dx, dy, big] of [[-8, -9, 5], [0, -12, 6], [8, -9, 5], [-11, -2, 3], [11, -2, 3]]) pen.disc(x + dx, y + dy, big, big, '#d8553a');
    pen.rect(x - 3, y + r * 0.62, 7, 2, 'r');
  } else if (id === 'haken') {
    pen.disc(x, y - r * 0.95, r * 0.9, 3, 'k');
    for (const side of [-1, 1]) {
      pen.limb(x + side, y + 5, x + side * 8, y + 5, 1, 'k');
      pen.limb(x + side * 8, y + 5, x + side * 10, y + 1, 0.8, 'k');
    }
    pen.disc(x + r * 0.42, y - 2, 3.4, 3.2, 'rgba(255,225,77,0.45)');
  } else {
    pen.disc(x, y + r * 0.95, r * 0.8, 6, 'o');
    pen.rect(x - 3, y + r * 0.62, 7, 2, 'k');
    pen.rect(x - r, y - r - 3, r * 2 + 1, 6, 'y');
    for (const dx of [-r + 1, 0, r - 1]) {
      pen.limb(x + dx, y - r - 2, x + dx, y - r - 9, 1.5, 'y');
      pen.disc(x + dx, y - r - 11, 1.5, 1.5, 'r');
    }
  }
  if (sick) for (let i = 0; i < 4; i += 1) {
    const a = t * 0.12 + i * 1.57;
    pen.text('★', x - 2 + Math.cos(a) * (r + 6), y - r - 6 + Math.sin(a) * 4, 'y');
  }
};

const fighter = (pen: Pen, game: Faustkoenig): void => {
  const { foe, time } = game;
  const body = BODIES[foe.id];
  const { mood, t, tell } = foe;
  const bob = mood === 'guard' ? Math.sin(time * 0.13) * 2 : 0;
  const wind = mood === 'tell' ? Math.min(t / tell, 1) : 0;
  const side = foe.shown === 'links' ? -1 : foe.shown === 'rechts' ? 1 : 0;
  const lash = mood === 'strike' ? Math.max(0, 1 - Math.abs(t - 5) / 9) : 0;
  const hit = mood === 'hurt' ? Math.max(0, 1 - t / 14) : 0;
  const sink = mood === 'down' ? Math.min(t / 40, 1) : 0;
  const x = 80 + bob - side * wind * 6 + side * lash * 6 + Math.sin(time * 0.9) * hit * 3 + (mood === 'open' ? Math.sin(time * 0.07) * 4 : 0);
  const feet = 146;
  const scale = body.tall * (1 + lash * 0.08);
  const hips = feet - 34 * scale + sink * 26;
  const chest = hips - 27 * scale + sink * 14;
  const head = chest - 22 * scale - hit * 4 + sink * 10 + (mood === 'open' ? 3 : 0);
  pen.disc(80, feet + 4, 30, 5, 'rgba(8,10,40,0.45)');
  for (const s of [-1, 1]) {
    pen.limb(x + s * 7, hips, x + s * (12 + sink * 8), feet, 5, 'k');
    pen.limb(x + s * 7, hips, x + s * (12 + sink * 8), feet, 4, body.skin);
    pen.disc(x + s * (12 + sink * 8) + s * 2, feet + 2, 7, 3, 'k');
    pen.disc(x + s * (12 + sink * 8) + s * 2, feet + 1, 6, 2, 'w');
    pen.limb(x + s * 6, hips - 2, x + s * 9, hips + 9, 7, body.shorts);
  }
  pen.disc(x, chest + 6, body.wide + 1, 19 * scale + 1, 'k');
  pen.disc(x, chest + 6, body.wide, 19 * scale, body.skin);
  pen.disc(x, chest + 15, body.wide * 0.72, 9, body.shade);
  pen.disc(x, chest + 13, body.wide * 0.7, 8, body.skin);
  for (const s of [-1, 1]) pen.disc(x + s * body.wide * 0.45, chest + 1, body.wide * 0.36, 1.5, body.shade);
  pen.rect(x - body.wide * 0.85, hips - 7, body.wide * 1.7 + 1, 6, 'u');
  pen.rect(x - 3, hips - 8, 7, 7, 'y');
  const arms = [-1, 1].map((s) => {
    const shoulder = [x + s * body.wide * 0.95, chest - 2] as const;
    if (sink || mood === 'open') return { s, shoulder, fist: [x + s * (body.wide + 8), chest + 26 + Math.sin(time * 0.08 + s) * 2] as const, r: 7 };
    if (mood === 'taunt') return { s, shoulder, fist: [x + s * (body.wide + 4), chest - 24 + Math.sin(time * 0.2) * 4] as const, r: 7 };
    const mine = side === s || (side === 0 && s === 1);
    if (mine && mood === 'tell') return { s, shoulder, fist: (side === 0 ? [x + 10, head - 18 - wind * 14] : [x + s * (body.wide + 8 + wind * 14), chest - 6 - wind * 8]) as readonly [number, number], r: 8 + wind * 2 };
    if (mine && mood === 'strike') return { s, shoulder, fist: [x + (side === 0 ? 0 : s * 22) * (1 - lash * 0.3), chest + 8 + lash * 46] as const, r: 8 + lash * 9 };
    return { s, shoulder, fist: [x + s * 9, head + 13 + Math.sin(time * 0.13 + s) * 1.5] as const, r: 8 };
  });
  for (const { shoulder, fist } of arms) {
    pen.limb(...shoulder, ...fist, 5.5, 'k');
    pen.limb(...shoulder, ...fist, 4.5, body.skin);
  }
  face(pen, foe.id, x + (mood === 'hurt' ? Math.sin(t) * 3 : 0), head, 11 * scale, game);
  for (const { fist, r, s } of arms) {
    const mine = side === s || (side === 0 && s === 1);
    glove(pen, ...fist, r, mood === 'tell' && mine && Math.floor(t / 5) % 2 ? 'w' : body.glove);
  }
};

const you = (pen: Pen, game: Faustkoenig): void => {
  const { stance, t, time } = game;
  const dodge = { links: -1, rechts: 1 }[stance as 'links'] ?? 0;
  const curve = Math.sin(Math.min(t / 24, 1) * Math.PI);
  const x = 80 + dodge * 34 * curve + Math.sin(time * 0.11) * 1.5;
  const y = 176 + (stance === 'duck' ? 22 * curve : 0) + (stance === 'down' ? 40 : 0) + (stance === 'hurt' ? Math.sin(t) * 3 : 0);
  const punch = stance === 'jab' || stance === 'cross' ? Math.sin(Math.min(t / (stance === 'jab' ? 13 : 19), 1) * Math.PI) : 0;
  const fists = [[-15, -20], [15, -20]].map(([dx, dy], i) => (punch > 0 && i === (stance === 'cross' ? 1 : 0) ? [x + dx * (1 - punch * 0.8), y + dy - punch * 44, 7 - punch] : [x + dx, y + dy, 7])) as [number, number, number][];
  for (const [i, [fx, fy]] of fists.entries()) {
    pen.limb(x + (i ? 19 : -19), y + 6, fx, fy, 5.5, 'k');
    pen.limb(x + (i ? 19 : -19), y + 6, fx, fy, 4.5, 's');
  }
  // Schultern und Hinterkopf, das Trikot in Kneipengrün
  pen.disc(x, y + 14, 25, 17, 'k');
  pen.disc(x, y + 14, 24, 16, 'N');
  pen.disc(x, y + 7, 15, 5, 'n');
  pen.disc(x, y - 7, 10, 11, 'k');
  pen.disc(x, y - 7, 9, 10, 'h');
  pen.disc(x - 3, y - 11, 4, 4, '#a9622f');
  for (const [fx, fy, r] of fists) glove(pen, fx, fy, r, 'r');
};

const bar = (pen: Pen, x: number, y: number, w: number, share: number, ink: Ink, left: boolean): void => {
  pen.rect(x - 1, y - 1, w + 2, 7, 'w');
  pen.rect(x, y, w, 5, 'k');
  const full = Math.round(w * Math.max(share, 0));
  pen.rect(left ? x : x + w - full, y, full, 5, share < 0.3 ? 'r' : ink);
  pen.rect(left ? x : x + w - full, y, full, 1, 'rgba(255,255,255,0.5)');
};

export const paintFaustkoenig = (pen: Pen, game: Faustkoenig): void => {
  const { foe, time, stance, t } = game;
  pen.ink.drawImage(pen.plate('ring', ring), 0, 0);
  // Blitzlichter auf den Rängen
  if (time % 11 === 0 || foe.mood === 'down') pen.disc((time * 37) % 160, 34 + ((time * 13) % 46), 2, 2, 'w');
  fighter(pen, game);
  you(pen, game);
  if (stance === 'hurt' && t < 5) pen.rect(0, 0, pen.w, pen.h, 'rgba(255,40,60,0.35)');
  if (game.mark) pen.text(`+${game.mark.points}`, 112, 70 - game.mark.t * 0.5, 'y', { shadow: true });
  pen.rect(0, 0, pen.w, 22, 'k');
  bar(pen, 4, 12, 58, game.hp / 100, 'n', true);
  bar(pen, 98, 12, 58, foe.left / foe.hp, 'o', false);
  pen.text(String(game.score), 4, 2, 'w');
  pen.text(BODIES[foe.id].name, 156, 2, 'l', { align: 'right' });
  pen.text(String(Math.max(0, Math.ceil(game.clock / 60))), 80, 12, 'y', { align: 'center' });
  for (let i = 0; i < 3; i += 1) pen.text('★', 4 + i * 7, 180, i < game.stars ? 'y' : 'G');
  for (let i = 0; i < Math.min(game.lives ?? 0, 6); i += 1) pen.text('♥', 151 - i * 7, 180, 'r');
  if (foe.mood === 'taunt' && stance !== 'down' && foe.t < 80) pen.text(foe.t < 45 ? `KAMPF ${game.level}` : 'BOXT!', 80, 40, 'y', { size: 2, align: 'center', shadow: true });
  if (foe.mood === 'down') pen.text('K.O.!', 80, 40, 'y', { size: 3, align: 'center', shadow: true });
  if (stance === 'down') pen.text(String(Math.min(9, 1 + Math.floor(t / 11))), 80, 60, 'w', { size: 4, align: 'center', shadow: true });
};
