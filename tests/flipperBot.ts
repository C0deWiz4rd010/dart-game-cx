import { IDLE, type Pad } from '../src/game/arcade/core';
import type { Flipper } from '../src/game/arcade/flipper';
import { FLIPPER } from '../src/game/arcade/flipperTable';
import type { Rng } from '../src/game/rules/rng';

/** Spielt Flipper wie ein Mensch: schlägt, wenn die Kugel über dem Finger ist, mal früher, mal später. `skill` von 0 bis 1. */
export const flipperBot = (rng: Rng, skill: number): ((game: Flipper) => Pad) => {
  let power = 0.5 + rng.next() * 0.5;
  const held = [0, 0];
  let aim = [0, 0];
  const pick = (): number[] => [0, 1].map(() => 3 + rng.next() * 5 + (rng.next() - 0.5) * (1 - skill) * 7);
  aim = pick();
  return (game) => {
    if (game.balls.some(({ on }) => on === 'bahn') && game.pull < power) return { ...IDLE, y: 1 };
    if (game.pull > 0) power = 0.4 + rng.next() * 0.6;
    [-1, 1].forEach((side, i) => {
      if (held[i] > 0) held[i] -= 1;
      for (const { x, y, vy, on } of game.balls) {
        // Weg vom Drehpunkt zur Mitte hin
        const along = FLIPPER.x - side * x;
        if (on === 'feld' && held[i] === 0 && vy < 25 && y < FLIPPER.y + 3.4 - along * 0.35 && y > 6 && along > aim[i] && along < 10.5) {
          held[i] = 14;
          aim = pick();
        }
      }
    });
    return { ...IDLE, a: held[0] > 4, b: held[1] > 4 };
  };
};
