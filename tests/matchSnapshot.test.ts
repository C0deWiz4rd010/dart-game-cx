import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { createMatch, reduce, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { engineFor, matchConfig } from '../src/game/flow/matchSetup';
import { CUP_KEY, MATCH_KEY, MatchSnapshot, OpenMatches, parseMatch } from '../src/game/save/matchSnapshot';
import { defaultChoice, requestOf } from '../src/ui/screens/setup';

const names = { owner: 'Du', guest: 'Gast', guest2: 'Ben', guest3: 'Ida' };
const memory = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
};
const midMatch = (): MatchState => {
  const { format, seats } = requestOf(defaultChoice(), names);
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

describe('Offene Matches', () => {
  const cup = (): MatchState => ({ ...midMatch(), matchId: 'cup:3:1' });

  it('ein anderes Match verdrängt das Turniermatch nicht', () => {
    const saved = new OpenMatches(memory());
    saved.save('cup:3:1', cup());
    saved.save('frei', { ...midMatch(), matchId: 'frei' });
    saved.save('ladder:heinz:0', { ...midMatch(), matchId: 'ladder:heinz:0' });
    expect(saved.list().map(({ matchId }) => matchId)).toEqual(['cup:3:1', 'ladder:heinz:0']);
    saved.save('ladder:heinz:0', null);
    expect(saved.list()).toEqual([cup()]);
    expect(saved.find('cup:3:1')).toEqual(cup());
    expect(saved.find('cup:3:2')).toBeNull();
    saved.clear();
    expect(saved.list()).toEqual([]);
  });

  it('überschreibt beim Verlassen nie, was ein anderer Tab inzwischen gespielt hat', () => {
    const saved = new OpenMatches(memory());
    const mine = { ...midMatch(), matchId: 'frei' };
    saved.save('', mine);
    saved.keep('', { ...mine, phaseMs: 777 });
    expect(saved.list()[0].phaseMs).toBe(777);
    for (const other of [{ ...mine, throwId: mine.throwId + 1 }, { ...mine, seed: mine.seed + 1 }, { ...mine, run: 7, throwId: 0 }, null]) {
      saved.save('', other);
      saved.keep('', mine);
      expect(saved.list()).toEqual(other ? [other] : []);
    }
  });

  it('ein Match aus der Geschichte hat seinen eigenen Platz, auch wenn es früher beim freien Spiel lag', () => {
    const tale = { ...midMatch(), matchId: 'tale:heinz' };
    const storage = memory();
    new MatchSnapshot(storage).save(tale);
    const saved = new OpenMatches(storage);
    expect(saved.find('tale:heinz')).toEqual(tale);
    saved.save('frei', { ...midMatch(), matchId: 'frei' });
    saved.save('tale:heinz', tale);
    expect(saved.list().map(({ matchId }) => matchId)).toEqual(['tale:heinz', 'frei']);
  });

  it('holt ein Turniermatch vom früheren gemeinsamen Platz', () => {
    const storage = memory();
    new MatchSnapshot(storage).save(cup());
    expect(new OpenMatches(storage).list()).toEqual([cup()]);
    expect(new MatchSnapshot(storage).load()).toBeNull();
    expect(new MatchSnapshot(storage, CUP_KEY).load()).toEqual(cup());
    // Ein zweiter Start ändert nichts mehr.
    expect(new OpenMatches(storage).list()).toEqual([cup()]);
  });
});

describe('Spielauswahl', () => {
  it('baut Gegner, Gast und Solospiel', () => {
    const duel = requestOf({ ...defaultChoice(), opponent: 'rex', strength: 15, legs: 2 }, names);
    expect(duel.format.legsToWin).toBe(2);
    expect(duel.seats.map((s) => [s.kind, s.rivalId, s.strengthOffset])).toEqual([['human', null, 0], ['bot', 'rex', 15]]);
    expect(requestOf({ ...defaultChoice(), opponent: 'guest' }, names).seats.map((s) => s.profile)).toEqual(['owner', 'guest']);
    expect(requestOf({ ...defaultChoice(), opponent: 'solo' }, names).seats).toHaveLength(1);
  });
});
