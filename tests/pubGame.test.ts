import { describe, expect, it } from 'vitest';
import { PubGame } from '../src/game/bar/PubGame';
import type { FigureId } from '../src/game/characters/figures';

const play = (who: [FigureId, FigureId], seed: number): { game: PubGame; darts: number; visits: number } => {
  const game = new PubGame(who, seed);
  let [darts, visits] = [0, 0];
  while (game.winner === null && visits < 200) {
    const before = game.rests[game.seat];
    let dart = game.throwDart();
    darts += 1;
    let inVisit = 1;
    while (!dart.visitOver) {
      dart = game.throwDart();
      darts += 1;
      inVisit += 1;
    }
    visits += 1;
    expect(inVisit).toBeLessThanOrEqual(3);
    // Die Tafel zeigt immer, was wirklich gefallen ist.
    expect(before - game.rests[game.seat]).toBe(dart.score);
    if (game.winner === null) game.pass();
  }
  return { game, darts, visits };
};

describe('Partie der Gäste', () => {
  it('geht nach Regeln zu Ende und hat genau einen Sieger', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const { game, visits } = play(['heinz', 'mia'], seed);
      expect(game.winner, `Partie ${seed}`).not.toBeNull();
      expect(game.rests[game.winner as 0 | 1]).toBe(0);
      expect(game.rests[1 - (game.winner as 0 | 1)]).toBeGreaterThan(0);
      expect(visits).toBeLessThan(80);
    }
  });

  it('wechselt nach jeder Aufnahme und räumt die Scheibe', () => {
    const game = new PubGame(['bruno', 'selma'], 7);
    while (!game.throwDart().visitOver);
    expect(game.seat).toBe(0);
    game.pass();
    expect(game.seat).toBe(1);
    expect(game.throwDart().stuck).toEqual([]);
  });

  it('gewinnt meistens, wer besser ist', () => {
    const wins = Array.from({ length: 60 }, (_, seed) => play(['heinz', 'rex'], seed + 1).game.winner).filter((winner) => winner === 1).length;
    expect(wins).toBeGreaterThan(40);
  });
});
