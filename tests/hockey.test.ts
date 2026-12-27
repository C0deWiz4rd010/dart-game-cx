import { describe, expect, it } from 'vitest';
import { IDLE, STEP_S, type Pad } from '../src/game/arcade/core';
import { DOUBLE_AT, GOALS, Hockey, type HockeyFoe, type HockeyNews } from '../src/game/arcade/hockey';
import { HOCKEY_RIVALS, Hand, STYLES, TABLE, type Style } from '../src/game/arcade/hockeyRivals';
import { createRng } from '../src/game/rules/rng';

/** Testspieler: dieselbe Rechnung wie die Gegner, nur auf der anderen Seite und mit dem Finger. */
const match = (foe: HockeyFoe, seed: number, style: Style, easy = false): { game: Hockey; news: HockeyNews[] } => {
  const game = new Hockey(createRng(seed), easy, foe);
  const hand = new Hand(style, createRng(seed + 900), -1);
  const news: HockeyNews[] = [];
  while (!game.over && game.time < 60 * 60 * 12) {
    const { vx, vz } = hand.move(game.own, game.pucks);
    const pad: Pad = { ...IDLE, point: { x: game.own.x + vx / 32, y: game.own.z + vz / 32 } };
    game.step(pad);
    for (const { x, z } of game.pucks) {
      if (Math.abs(x) > TABLE.x || Math.abs(z) > TABLE.z + 3 * TABLE.puck) throw new Error(`Puck ausgebüxt: ${x} ${z}`);
    }
    news.push(...game.takeNews());
  }
  return { game, news };
};
const wins = (foe: HockeyFoe, style: Style, count = 16, easy = false): number => Array.from({ length: count }, (_, i) => match(foe, i + 1, style, easy).game).filter(({ mine }) => mine >= GOALS).length / count;

/** Übung, gut, sehr gut: gemessen an dem, was ein Daumen auf Glas schafft. */
const SOLID: Style = { speed: 150, react: 0.2, power: 250, spread: 0.18, bank: 0.15, home: 18, nap: 0 };

describe('Lufthockey', () => {
  it('endet immer bei sieben Toren', () => {
    for (const foe of HOCKEY_RIVALS) {
      const { game } = match(foe, 5, SOLID);
      expect(game.over, foe).toBe(true);
      expect(Math.max(game.mine, game.theirs)).toBe(GOALS);
    }
  });

  it('wird von Gegner zu Gegner schwerer', () => {
    const chance = HOCKEY_RIVALS.map((foe) => wins(foe, SOLID));
    expect(chance[0]).toBeGreaterThan(0.85);
    expect(chance[1]).toBeGreaterThan(0.6);
    expect(chance[6]).toBeLessThan(0.25);
    expect((chance[0] + chance[1] + chance[2]) / 3).toBeGreaterThan((chance[4] + chance[5] + chance[6]) / 3 + 0.3);
    // Auch die Hallenchefin ist zu schlagen.
    expect(wins('lotte', { ...STYLES.lotte, speed: 330, power: 420, react: 0.05 })).toBeGreaterThan(0.5);
  });

  it('gibt im leichten Modus mehr Luft', () => {
    expect(wins('mia', SOLID, 16, true)).toBeGreaterThan(wins('mia', SOLID));
  });

  it('bringt einmal je Partie den Doppelpuck', () => {
    const { news } = match('mia', 3, SOLID);
    expect(news.filter(({ id }) => id === 'double').length).toBeLessThanOrEqual(1);
    const goals = news.filter(({ id }) => id === 'goal').length;
    if (goals > DOUBLE_AT + 1) expect(news.some(({ id }) => id === 'double')).toBe(true);
  });

  it('nimmt den Puck weg, wenn niemand schlägt', () => {
    const game = new Hockey(createRng(2), false, 'duo');
    const news: HockeyNews[] = [];
    for (let i = 0; i < 12 / STEP_S; i += 1) {
      game.step(IDLE);
      news.push(...game.takeNews());
    }
    expect(news.some(({ id }) => id === 'hold')).toBe(true);
    expect(game.score).toBe(0);
  });

  it('lässt zu zweit beide Hände steuern und hält jede auf ihrer Seite', () => {
    const game = new Hockey(createRng(2), false, 'duo');
    for (let i = 0; i < 60; i += 1) game.step({ ...IDLE, point: { x: 30, y: -60 }, second: { x: 0, y: 0, point: { x: -30, y: 60 } } });
    expect(game.own.z).toBeGreaterThanOrEqual(TABLE.mallet);
    expect(game.rival.z).toBeLessThanOrEqual(-TABLE.mallet);
    expect(game.own.x).toBeCloseTo(30, 0);
    expect(game.rival.x).toBeCloseTo(-30, 0);
  });

  it('spielt im Stand von allein', () => {
    const game = new Hockey(createRng(4), true, 'mia');
    for (let i = 0; i < 60 * 60 * 6 && !game.over; i += 1) game.step({ ...IDLE, demo: true });
    expect(game.mine + game.theirs).toBeGreaterThan(3);
  });
});
