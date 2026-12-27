import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { CRACKS_AFTER, nerveLevel, nervesOf } from '../src/game/ai/nerves';
import { ARCADE_RIVALS, RIVALS } from '../src/game/ai/roster';
import { createMatch, type FlowDeps, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { DartKey } from '../src/game/rules/rng';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import type { Pulse, Why } from '../src/game/flow/pressure';
import { watchMood } from '../src/game/flow/turnShow';
import { thrown } from './thrown';

const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: () => thrown('S1') };
const BOT = 1;
/** Finale in der Stadthalle, der Gegner ist dran. */
const final = (id: string, swing = 0, why: Why | null = null, slips = 0, stage = 15): MatchState => {
  const pulse: Pulse = { swing: [0, swing], why: [null, why], slips: [0, slips], breathed: false };
  const format = { ...x01Format(501, 'double', 2), pressure: { stage, ...(stage > 0 && { round: 'final' as const }) } };
  return { ...createMatch(matchConfig(format, [humanSeat('Du', 'owner'), botSeat(id, id)], 5), deps), seat: BOT, pulse };
};
const at = (...args: Parameters<typeof final>) => nervesOf(final(...args), BOT);

describe('Nerven der Gegner', () => {
  it('ohne Druck wirft jeder genau wie früher', () => {
    const state = final('bruno');
    const { pressure: _, ...format } = state.format;
    const old: MatchState = { ...state, format, pulse: undefined };
    const key: DartKey = { matchSeed: 5, leg: 0, visit: 0, seat: BOT, dart: 0 };
    expect(nervesOf(old, BOT)).toMatchObject({ mood: 'calm', spread: 1, onDouble: 1 });
    const quiet = final('bruno', 0, null, 0, 0);
    expect(planBotDart(quiet, key)).toEqual(planBotDart(old, key));
  });

  it('eine 180 trifft jeden anders', () => {
    const [heinz, kalle, bruno, selma] = ['heinz', 'kalle', 'bruno', 'selma'].map((id) => at(id, 20, 'max'));
    expect(selma.spread).toBeLessThan(1.05);
    expect(selma.mood).toBe('cool');
    expect(heinz.spread).toBeLessThan(kalle.spread);
    expect(kalle.spread).toBeLessThan(bruno.spread);
    expect(bruno).toMatchObject({ mood: 'tense' });
    expect(bruno.onDouble).toBeGreaterThan(1.02);
    expect(kalle.onDouble).toBe(1);
  });

  it('Mia blüht auf, Rex wird wütend und besser, bis er zweimal patzt', () => {
    expect(at('mia', 20, 'max')).toMatchObject({ mood: 'lit' });
    expect(at('mia', 20, 'max').spread).toBeLessThan(1);
    expect(at('rex', 20, 'max')).toMatchObject({ mood: 'angry' });
    expect(at('rex', 20, 'max').spread).toBeLessThan(1);
    expect(at('rex', 28, 'missed', CRACKS_AFTER)).toMatchObject({ mood: 'cracked' });
    expect(at('rex', 28, 'missed', CRACKS_AFTER).spread).toBeGreaterThan(1.1);
  });

  it('hält sich in Grenzen und wirkt beim echten Wurf', () => {
    for (const { id } of [...RIVALS, ...ARCADE_RIVALS]) for (const swing of [-30, 0, 20, 50]) for (const slips of [0, 3]) {
      const { felt, spread, onDouble } = at(id, swing, swing > 0 ? 'max' : null, slips, 30);
      expect(felt, id).toBeGreaterThanOrEqual(0);
      expect(felt, id).toBeLessThanOrEqual(1);
      expect(spread, id).toBeGreaterThan(0.85);
      expect(spread, id).toBeLessThanOrEqual(1.25);
      expect(onDouble, id).toBeLessThanOrEqual(1.12);
    }
    const off = (state: MatchState, visit: number): number => {
      const { aim, settled } = planBotDart({ ...state, mode: { ...(state.mode as X01State) } }, { matchSeed: 9, leg: 0, visit, seat: BOT, dart: 0 });
      return Math.hypot(settled.point.x - aim.x, settled.point.y - aim.y);
    };
    const sum = (state: MatchState): number => Array.from({ length: 200 }, (_, i) => off(state, i)).reduce((a, b) => a + b, 0);
    expect(sum(final('bruno', 40, 'max', 0, 30))).toBeGreaterThan(sum(final('bruno', 0, null, 0, 0)) * 1.1);
  });

  it('steht auf der Karte und im Gesicht', () => {
    expect(['mia', 'kalle', 'heinz', 'selma'].map(nerveLevel)).toEqual([4, 3, 4, 5]);
    const strong = { score: 140, bust: false, won: false };
    expect(watchMood(strong).expression).toBe('shocked');
    expect(watchMood(strong, 'tense').expression).toBe('nervous');
    expect(watchMood(strong, 'angry').expression).toBe('angry');
    expect(watchMood({ ...strong, bust: true }, 'tense').expression).toBe('smug');
  });
});
