import { describe, expect, it } from 'vitest';
import { MARKS } from '../src/game/arcade/purse';
import { bots, MAKE, play } from './arcadeBots';

const GAMES = Object.keys(MAKE) as (keyof typeof MAKE)[];
const MACHINE = { weltraum: 'weltraum', keks: 'keksklau', faust: 'faust', block: 'block' } as const;
const middle = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

describe('Automatenspiele mit einem Testspieler', () => {
  it('kennt zu jedem Spiel einen Testspieler', () => expect(Object.keys(bots).sort()).toEqual([...GAMES].sort()));

  it.each(GAMES)('%s: gleicher Start, gleiches Ergebnis', (id) => {
    const [a, b] = [play(id, 7, 0.6, false), play(id, 7, 0.6, false)];
    expect([a.score, a.time, a.level]).toEqual([b.score, b.time, b.level]);
  });

  it.each(GAMES)('%s: Können zahlt sich aus, Lose sind erreichbar', (id) => {
    const scores = (skill: number, easy = false): number => middle(Array.from({ length: 7 }, (_, i) => play(id, i * 71 + 5, skill, easy).score));
    const [poor, good] = [scores(0.2), scores(0.95)];
    expect(good).toBeGreaterThan(poor);
    expect(good).toBeGreaterThan(MARKS[MACHINE[id]]![0]);
    expect(scores(0.2, true)).toBeGreaterThan(0);
  }, 20000);
});
