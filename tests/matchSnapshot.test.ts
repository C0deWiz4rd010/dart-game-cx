import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { createMatch, reduce, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { engineFor, matchConfig } from '../src/game/flow/matchSetup';
import { MATCH_KEY, MatchSnapshot, parseMatch } from '../src/game/save/matchSnapshot';
import { DEFAULT_CHOICE, requestOf } from '../src/ui/screens/setup';

const names = { owner: 'Du', guest: 'Gast' };
const memory = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
};
const midMatch = (): MatchState => {
  const { format, seats } = requestOf(DEFAULT_CHOICE, names);
  const deps = { engine: engineFor('x01'), planBotDart };
  const events: FlowEvent[] = [{ t: 'start' }];
  return events.reduce((state, ev) => reduce(state, ev, deps).state, createMatch(matchConfig(format, seats, 7), deps));
};

describe('Offenes Match', () => {
  it('kommt unverändert zurück', () => {
    const storage = memory();
    const state = midMatch();
    new MatchSnapshot(storage).save(state);
    expect(new MatchSnapshot(storage).load()).toEqual(state);
  });

  it('verwirft kaputte und fremde Daten', () => {
    const storage = memory();
    for (const text of ['', '{', 'null', '[]', '{"v":1}', '{"v":99}', JSON.stringify({ ...midMatch(), seats: [] }), JSON.stringify({ ...midMatch(), phase: 'quatsch' })]) {
      storage.setItem(MATCH_KEY, text);
      expect(new MatchSnapshot(storage).load(), text.slice(0, 40)).toBeNull();
    }
    expect(parseMatch(undefined)).toBeNull();
  });

  it('löscht das Match und verträgt fehlenden Speicher', () => {
    const storage = memory();
    const snapshot = new MatchSnapshot(storage);
    snapshot.save(midMatch());
    snapshot.save(null);
    expect(snapshot.load()).toBeNull();
    const without = new MatchSnapshot(null);
    without.save(midMatch());
    expect(without.load()).toBeNull();
  });
});

describe('Spielauswahl', () => {
  it('baut Gegner, Gast und Solospiel', () => {
    const duel = requestOf({ ...DEFAULT_CHOICE, opponent: 'rex', strength: 15, legs: 2 }, names);
    expect(duel.format.legsToWin).toBe(2);
    expect(duel.seats.map((s) => [s.kind, s.rivalId, s.strengthOffset])).toEqual([['human', null, 0], ['bot', 'rex', 15]]);
    expect(requestOf({ ...DEFAULT_CHOICE, opponent: 'guest' }, names).seats.map((s) => s.profile)).toEqual(['owner', 'guest']);
    expect(requestOf({ ...DEFAULT_CHOICE, opponent: 'solo' }, names).seats).toHaveLength(1);
  });
});
