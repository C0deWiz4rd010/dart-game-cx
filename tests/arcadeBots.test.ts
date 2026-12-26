import { describe, expect, it } from 'vitest';
import { botBanks, planBotDart } from '../src/game/ai/botPlanner';
import { bestAim } from '../src/game/ai/planWorth';
import { RIVALS } from '../src/game/ai/roster';
import { createMatch, reduce, skipToHuman, type FlowDeps, type FlowStep, type MatchState } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, matchConfig } from '../src/game/flow/matchSetup';
import type { ArcadeModeId } from '../src/game/flow/modeEngine';
import { ARCADE_ENGINES, ARCADE_NEEDS } from '../src/game/flow/modes/arcadeModes';
import { SOFT } from '../src/game/rules/board';

const IDS = Object.keys(ARCADE_ENGINES) as ArcadeModeId[];
const depsOf = (mode: ArcadeModeId): FlowDeps => ({ engine: engineFor(mode), planBotDart, botBanks });
const bots = (n: number, from: number) => Array.from({ length: n }, (_, i) => RIVALS[(from + i) % RIVALS.length]).map(({ id, name }) => botSeat(name, id));

describe('Automatenspiele mit der KI', () => {
  const withBots = IDS.filter((id) => ARCADE_NEEDS[id] !== 'team');

  it.each(withBots)('%s: 60 Partien enden alle mit einem Sieger und lassen sich vorspulen', (mode) => {
    const deps = depsOf(mode);
    for (let seed = 0; seed < 60; seed += 1) {
      const first = createMatch(matchConfig(arcadeModeFormat(mode), bots(2 + (seed % 3), seed), seed), deps);
      const quick = skipToHuman(first, deps).state;
      expect(quick.phase, `${seed}`).toBe('result');
      expect(quick.winner, `${seed}`).not.toBeNull();
      if (seed % 9 > 0) continue;
      let slow: MatchState = first;
      while (slow.phase !== 'result') {
        const step: FlowStep = reduce(slow, { t: 'tick', dtMs: 700 }, deps);
        expect(step.state).not.toBe(slow);
        slow = step.state;
      }
      expect([slow.mode, slow.winner, slow.stats]).toEqual([quick.mode, quick.winner, quick.stats]);
    }
  });

  it.each(withBots)('%s: Der Stärkere gewinnt öfter', (mode) => {
    const deps = depsOf(mode);
    let wins = 0;
    for (let seed = 0; seed < 120; seed += 1) {
      const seats = [botSeat('Rex', 'rex'), botSeat('Heinz', 'heinz')];
      const strong = seed % 2;
      const { winner } = skipToHuman(createMatch(matchConfig(arcadeModeFormat(mode), strong ? seats.reverse() : seats, seed), deps), deps).state;
      if (winner === strong) wins += 1;
    }
    expect(wins).toBeGreaterThan(72);
  });

  it('zielt dorthin, wo es am meisten bringt', () => {
    const on20 = bestAim((field) => (field.segment === 20 ? 1 : 0), 12, SOFT);
    expect(SOFT.fieldAt(on20.aim).segment).toBe(20);
    expect(on20.value).toBeGreaterThan(0.6);
    expect(bestAim((field) => (field.segment === null ? -10 : 0), 20, SOFT).value).toBeGreaterThan(-0.01);
    expect(bestAim(() => 0, 20, SOFT)).toEqual({ aim: { x: 0, y: 0 }, value: 0 });
  });
});
