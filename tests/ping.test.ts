import { describe, expect, it } from 'vitest';
import { IDLE, type Pad } from '../src/game/arcade/core';
import { exitAngle, GHOST_STYLES, Ping, Reflex, RING, TO_WIN_DUO, TRACK_R, type GhostId } from '../src/game/arcade/ping';
import { createRng } from '../src/game/rules/rng';

/** Führt den unteren Schläger mit dem Können eines Automatengeistes. */
const play = (skill: GhostId, seed: number, easy = false): Ping => {
  const rng = createRng(seed);
  const game = new Ping(rng, easy);
  const hand = new Reflex(GHOST_STYLES[skill], createRng(seed + 99), 1);
  let angle = Math.PI / 2;
  while (!game.over && game.time < 60 * 1200) {
    angle = hand.move(game.own, game.ball);
    game.step({ ...IDLE, point: { x: Math.cos(angle) * TRACK_R, y: 40 } });
    expect(Math.hypot(game.ball.x, game.ball.y)).toBeLessThan(RING + 12);
  }
  return game;
};
const mean = (skill: GhostId, easy = false): number => [1, 2, 3, 4, 5, 6, 7, 8].reduce((sum, seed) => sum + play(skill, seed, easy).level, 0) / 8;

describe('Ping', () => {
  it('sagt voraus, wo der Ball ankommt', () => {
    expect(exitAngle(0, 0, 0, 1)).toBeCloseTo(Math.PI / 2);
    expect(exitAngle(10, 0, -5, 0)).toBeCloseTo(Math.PI);
  });

  it('wird von Gegner zu Gegner schwerer und geht immer zu Ende', () => {
    const [weak, fair, good] = [mean('blinki'), mean('dioda'), mean('kern')];
    expect(weak).toBeLessThan(fair);
    expect(fair).toBeLessThan(good);
    expect(weak).toBeGreaterThan(1);
    expect(good).toBeGreaterThan(3.5);
    expect(good).toBeLessThan(12);
    expect(mean('blinki', true)).toBeGreaterThan(weak);
  });

  it('macht den Ball durch das Bull wertvoller, höchstens dreifach', () => {
    const game = new Ping(createRng(3), false);
    while (game.wait > 0) game.step(IDLE);
    for (let i = 0; i < 4; i += 1) {
      Object.assign(game.ball, { x: 0, y: -30, vx: 0, vy: 200, spin: 0 });
      for (let k = 0; k < 16; k += 1) game.step(IDLE);
    }
    expect(game.value).toBe(3);
    Object.assign(game.ball, { x: 60, y: -60, vx: 200, vy: -200, spin: 0 });
    game.foe = -Math.PI + 0.4;
    for (let k = 0; k < 20 && game.mine === 0; k += 1) game.step(IDLE);
    expect(game.mine).toBe(3);
    expect(game.takeNews().filter(({ id }) => id === 'bull')).toHaveLength(2);
  });

  it('gehört zu zweit beiden Hälften und zählt keine Punkte', () => {
    const game = new Ping(createRng(5), false, true);
    const pad: Pad = { ...IDLE, x: 1, second: { x: 1, y: 0, point: null } };
    for (let i = 0; i < 20; i += 1) game.step(pad);
    // Beide drücken rechts, beide fahren nach rechts.
    expect(Math.cos(game.own)).toBeGreaterThan(0.2);
    expect(Math.cos(game.foe)).toBeGreaterThan(0.2);
    while (!game.over && game.time < 60 * 600) game.step(IDLE);
    expect(Math.max(game.mine, game.theirs)).toBeGreaterThanOrEqual(TO_WIN_DUO);
    expect(game.score).toBe(0);
  });

  it('spielt sich im Stand selbst vor', () => {
    const game = new Ping(createRng(8), true);
    for (let i = 0; i < 60 * 30; i += 1) game.step({ ...IDLE, demo: true });
    expect(game.takeNews().some(({ id }) => id === 'hit')).toBe(true);
  });
});
