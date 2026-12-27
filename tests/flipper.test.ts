import { describe, expect, it } from 'vitest';
import { IDLE, type Pad } from '../src/game/arcade/core';
import { CHAPTERS, Flipper, type FlipperNews } from '../src/game/arcade/flipper';
import { BUMPERS, FLIPPER, HOLE, LAMPS, LANE, LEFT, RAMP, RIGHT, TARGETS, TOP } from '../src/game/arcade/flipperTable';
import { createRng } from '../src/game/rules/rng';
import { flipperBot } from './flipperBot';

const play = (seed: number, skill: number, easy = false): { game: Flipper; seen: Record<string, number>; steps: number } => {
  const game = new Flipper(createRng(seed), easy);
  const bot = flipperBot(createRng(seed + 999), skill);
  const seen: Record<string, number> = {};
  let steps = 0;
  while (!game.over && steps < 60 * 900) {
    game.step(bot(game));
    steps += 1;
    for (const { id } of game.takeNews()) seen[id] = (seen[id] ?? 0) + 1;
    for (const { x, y, h } of game.balls) {
      if (!(x > LEFT - 1 && x < RIGHT + 1 && y < TOP + 1 && y > -20 && h > -3)) throw new Error(`Kugel weg: ${seed} ${x} ${y} ${h}`);
    }
  }
  return { game, seen, steps };
};
const run = (game: Flipper, pads: (i: number) => Pad, steps: number): FlipperNews[] => {
  const news: FlipperNews[] = [];
  for (let i = 0; i < steps; i += 1) {
    game.step(pads(i));
    news.push(...game.takeNews());
  }
  return news;
};

describe('Flipper Kometenjagd', () => {
  const games = Array.from({ length: 24 }, (_, i) => play(100 + i, 0.7));

  it('hält die Kugel auf dem Tisch und kommt immer zu einem Ende', () => {
    for (const { game, steps } of games) {
      expect(game.over).toBe(true);
      expect(steps).toBeLessThan(60 * 900);
    }
    const seconds = games.map(({ steps }) => steps / 60).sort((a, b) => a - b)[12];
    expect(seconds).toBeGreaterThan(60);
    expect(seconds).toBeLessThan(300);
  });

  it('lässt Rampe, Mondbahn, Mondbasis und Ziele erreichen', () => {
    for (const id of ['ramp', 'orbit', 'hole', 'target', 'bumper', 'chapter'] as const) expect(games.reduce((sum, { seen }) => sum + (seen[id] ?? 0), 0), id).toBeGreaterThan(games.length / 2);
  });

  it('spielt mit demselben Startwert genau gleich', () => {
    expect(play(7, 0.5).game.score).toBe(play(7, 0.5).game.score);
  });

  it('schießt nur mit gezogenem Abzug und rettet eine schnell verlorene Kugel', () => {
    const game = new Flipper(createRng(3), false);
    run(game, () => IDLE, 60);
    expect(game.balls[0]?.on).toBe('bahn');
    run(game, (i) => ({ ...IDLE, y: i < 50 ? 1 : 0 }), 120);
    expect(game.balls.some(({ on }) => on === 'feld')).toBe(true);
    expect(game.lives).toBe(3);
  });

  it('sperrt die Finger, wenn man zu viel stupst', () => {
    const game = new Flipper(createRng(5), false);
    run(game, (i) => ({ ...IDLE, y: i < 50 ? 1 : 0 }), 110);
    const news = run(game, (i) => ({ ...IDLE, y: i % 4 === 0 ? -1 : 0, a: true }), 60);
    expect(news.map(({ id }) => id)).toContain('tilt');
    expect(game.isTilted).toBe(true);
    expect(game.fingers[0].angle).toBeLessThan(0.4);
  });

  it('hat für jede Lampe einen Platz auf dem Tisch und für jedes Kapitel ein Ziel', () => {
    for (const [x, y] of Object.values(LAMPS)) {
      expect(x).toBeGreaterThan(LEFT);
      expect(x).toBeLessThan(RIGHT);
      expect(y).toBeLessThan(TOP);
    }
    expect(CHAPTERS).toHaveLength(5);
    expect(TARGETS.length + BUMPERS.length).toBeGreaterThan(5);
    expect(RAMP.length).toBeGreaterThan(20);
    expect(HOLE.y).toBeGreaterThan(FLIPPER.y);
    expect(LANE.x).toBeLessThan(RIGHT);
  });
});
