import { describe, expect, it } from 'vitest';
import { ARCADE_ENGINES } from '../src/game/flow/modes/arcadeModes';
import { BOSS_ROUNDS } from '../src/game/flow/modes/bossMode';
import { CHALLENGE_DARTS, CHALLENGE_LIMIT_MS } from '../src/game/flow/modes/challengeMode';
import { COUNT_UP_ROUNDS } from '../src/game/flow/modes/countUpMode';
import { FINISH_COUNT } from '../src/game/flow/modes/finishMode';
import { HIGH_SCORE_BEST, HIGH_SCORE_ROUNDS } from '../src/game/flow/modes/highScoreMode';
import { JACKPOT_ROUNDS } from '../src/game/flow/modes/jackpotMode';
import { KILLER_LIVES, KILLER_ROUNDS } from '../src/game/flow/modes/killerMode';
import { LADDER_GOAL, LADDER_ROUNDS, LADDERS, SLIDES } from '../src/game/flow/modes/ladderMode';
import { LUCKY_ROUNDS } from '../src/game/flow/modes/luckyMode';
import { MEMORY_ROUNDS } from '../src/game/flow/modes/memoryMode';
import { RUNNER_ROUNDS } from '../src/game/flow/modes/runnerMode';
import { SHANGHAI_ROUNDS } from '../src/game/flow/modes/shanghaiMode';
import { SPLIT_TARGETS } from '../src/game/flow/modes/splitMode';
import { TERRITORY_ROUNDS } from '../src/game/flow/modes/territoryMode';
import { TICTAC_ROUNDS } from '../src/game/flow/modes/ticTacMode';
import type { ModeId } from '../src/game/flow/modeEngine';
import { guideDe } from '../src/ui/texts/guide.de';

const words = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const text = (mode: ModeId): string => {
  const { goal, how, end, lights = '', tips } = guideDe.of(mode);
  return [goal, ...how, end, lights, ...tips].join(' ').toLowerCase();
};
const says = (mode: ModeId, n: number): void => expect([String(n), words[n]].some((word) => word !== undefined && text(mode).includes(word)), `${mode}: ${n}`).toBe(true);

describe('Spielhilfe', () => {
  it('erklärt jedes Spiel mit Ziel, Zählweise, Schluss und Tipps', () => {
    const modes: ModeId[] = ['x01', 'countup', 'cricket', 'clock', 'finish', 'challenge', 'practice', 'drill', ...(Object.keys(ARCADE_ENGINES) as ModeId[])];
    for (const mode of modes) {
      const { goal, how, end, tips } = guideDe.of(mode);
      for (const line of [goal, end, ...how, ...tips]) expect(line, mode).toMatch(/[.!?“]$/);
      expect(Math.min(how.length, tips.length), mode).toBeGreaterThan(0);
    }
  });

  it('nennt dieselben Zahlen wie die Regeln', () => {
    const rounds: [ModeId, number][] = [
      ['countup', COUNT_UP_ROUNDS], ['shanghai', SHANGHAI_ROUNDS], ['split', SPLIT_TARGETS.length], ['highscore', HIGH_SCORE_ROUNDS], ['highscore', HIGH_SCORE_BEST], ['runner', RUNNER_ROUNDS],
      ['memory', MEMORY_ROUNDS], ['territory', TERRITORY_ROUNDS], ['tictac', TICTAC_ROUNDS], ['jackpot', JACKPOT_ROUNDS], ['lucky', LUCKY_ROUNDS], ['ladder', LADDER_ROUNDS], ['ladder', LADDER_GOAL],
      ['boss', BOSS_ROUNDS], ['killer', KILLER_LIVES], ['killer', KILLER_ROUNDS], ['challenge', CHALLENGE_DARTS], ['challenge', CHALLENGE_LIMIT_MS / 1000], ['finish', FINISH_COUNT]
    ];
    for (const [mode, n] of rounds) says(mode, n);
    for (const [from, to] of [...Object.entries(LADDERS), ...Object.entries(SLIDES)]) expect(text('ladder')).toContain(`${from} auf ${to}`);
  });

  it('richtet sich bei 501 nach den gewählten Regeln', () => {
    const single = guideDe.of('x01', { mode: 'x01', start: 301, out: 'single', legsToWin: 1 });
    expect(single.goal).toContain('301');
    expect(single.how.join(' ')).toContain('Einfach-Out');
    expect(single.how.join(' ')).not.toContain('Doppel-In');
    expect(guideDe.of('x01', { mode: 'x01', start: 501, out: 'double', in: 'double', legsToWin: 1 }).how.join(' ')).toContain('Doppel-In');
  });
});
