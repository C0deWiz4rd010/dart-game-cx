import { describe, expect, it } from 'vitest';
import { IDLE, type Pad } from '../src/game/arcade/core';
import { BOX, CHUTE, Greifer, TRIES, type GreiferNews, type Toy } from '../src/game/arcade/greifer';
import { PLUSH, parseShelf } from '../src/game/arcade/plush';
import { createRng } from '../src/game/rules/rng';

/** Fährt über das Tier, das am freiesten liegt, und verfehlt es um höchstens `off` Zentimeter. */
const bot = (seed: number, off: number): ((game: Greifer) => Pad) => {
  const rng = createRng(seed);
  let [target, dx, dz]: [Toy | null, number, number] = [null, 0, 0];
  let calm = 0;
  return (game) => {
    if (game.phase !== 'fahren') {
      target = null;
      calm = 0;
      return IDLE;
    }
    if (!target) {
      target = [...game.toys].filter(({ x, z }) => Math.abs(x) < BOX.x - 7.5 && Math.abs(z) < BOX.z - 7.5).sort((a, b) => b.y + b.r - (a.y + a.r))[0] ?? game.toys[0];
      const turn = rng.next() * 6.28;
      [dx, dz] = [Math.cos(turn) * off, Math.sin(turn) * off];
    }
    const [wx, wz] = [target.x + dx - game.x, target.z + dz - game.z];
    const axis = (way: number): -1 | 0 | 1 => (Math.abs(way) < 1.2 ? 0 : way > 0 ? 1 : -1);
    const pad = { ...IDLE, x: axis(wx), y: axis(wz) };
    if (pad.x !== 0 || pad.y !== 0) calm = 0;
    else calm += 1;
    return { ...pad, a: calm > 90 };
  };
};
const play = (seed: number, off: number, easy = false, misses = 0): { game: Greifer; news: GreiferNews[]; steps: number } => {
  const game = new Greifer(createRng(seed), easy, {}, misses);
  const pad = bot(seed + 1, off);
  const news: GreiferNews[] = [];
  let steps = 0;
  for (; !game.over && steps < 60 * 200; steps += 1) {
    game.step(pad(game));
    news.push(...game.takeNews());
    for (const { x, y, z } of game.toys) if (!(Math.abs(x) < BOX.x && Math.abs(z) < BOX.z && y > -20 && y < BOX.top + 20)) throw new Error(`Tier weg ${seed} ${x} ${y} ${z}`);
  }
  return { game, news, steps };
};
const wins = (off: number, easy = false): number => {
  const all = Array.from({ length: 14 }, (_, i) => play(500 + i, off, easy).game.won.length);
  return all.reduce((sum, n) => sum + n, 0) / (14 * TRIES);
};

describe('Greifautomat', () => {
  it('füllt den Kasten, der Haufen liegt ruhig und nichts steckt im Schacht', () => {
    for (let seed = 0; seed < 12; seed += 1) {
      const { toys } = new Greifer(createRng(seed), false);
      expect(toys.length).toBeGreaterThan(12);
      for (const { x, y, z, ox, oz, r } of toys) {
        expect(x < CHUTE.x && z > CHUTE.z).toBe(false);
        expect(y).toBeGreaterThan(r * 0.8);
        expect(Math.hypot(x - ox, z - oz)).toBeLessThan(0.12);
      }
    }
  });

  it('belohnt Genauigkeit: Mittig gegriffen klappt es meistens, daneben selten', () => {
    const [good, fair, bad] = [wins(0.5), wins(2.6), wins(6)];
    expect(good).toBeGreaterThan(0.7);
    expect(fair).toBeLessThan(good);
    expect(bad).toBeLessThan(0.35);
    expect(wins(2.6, true)).toBeGreaterThan(fair);
  });

  it('endet nach drei Versuchen, auch wenn niemand etwas drückt', () => {
    const game = new Greifer(createRng(1), false);
    let steps = 0;
    for (; !game.over && steps < 60 * 200; steps += 1) game.step(IDLE);
    expect(game.over).toBe(true);
    expect(game.lives).toBe(0);
  });

  it('lässt Lotte nach drei Fehlgriffen nachhelfen', () => {
    const game = new Greifer(createRng(4), false, {}, 3);
    game.step(IDLE);
    expect(game.isHelped).toBe(true);
    expect(game.takeNews().map(({ id }) => id)).toContain('help');
  });

  it('legt immer etwas hinein, das im Regal noch fehlt', () => {
    const shelf = Object.fromEntries(PLUSH.slice(1).map(({ id }) => [id, 1]));
    for (let seed = 0; seed < 8; seed += 1) expect(new Greifer(createRng(seed), false, shelf).toys.map(({ id }) => id)).toContain(PLUSH[0].id);
  });

  it('liest das Regal aus jeder Datei', () => {
    expect(parseShelf({ krake: 2, hai: -1, quatsch: 4, ente: 'x' })).toEqual({ krake: 2 });
    expect(parseShelf(null)).toEqual({});
  });
});
