import { describe, expect, it } from 'vitest';
import { pressureFor } from '../src/game/career/stage';
import { siteOpen } from '../src/game/career/venues';
import { createMatch, reduce, type FlowDeps, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { STAGE, feltBy, loadOf } from '../src/game/flow/pressure';
import { cheerOf, firstTent, isTentLog, logVisit, tentLoad, tentMood } from '../src/game/flow/tent';
import { nervesOf } from '../src/game/ai/nerves';
import { plainGear } from '../src/game/rpg/gear';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave } from '../src/game/save/schema';
import { thrown } from './thrown';

const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: () => thrown('S1') };
const format: MatchFormat = { ...x01Format(501, 'double', 2), tent: true, pressure: { stage: STAGE.zelt } };

const table = (fmt = format) => {
  let state = createMatch(matchConfig(fmt, [{ ...humanSeat('Du', 'owner'), gear: plainGear('stammgast') }, humanSeat('Gast', 'guest')], 1), deps);
  const send = (ev: FlowEvent): void => void (state = reduce(state, ev, deps).state);
  const ready = (): void => {
    while (state.phase !== 'aiming' && state.phase !== 'result') send({ t: 'continue' });
  };
  send({ t: 'start' });
  ready();
  return {
    get state(): MatchState {
      return state;
    },
    visit: (...ids: string[]): void => ids.forEach((id) => {
      send({ t: 'holdStart' });
      send({ t: 'release', settled: thrown(id) });
      send({ t: 'landed', throwId: state.throwId });
      ready();
    })
  };
};

describe('Festzelt', () => {
  it('öffnet zusammen mit dem Hafen', () => {
    const { career } = defaultSave();
    expect(siteOpen(career, 'zelt')).toBe(false);
    expect(siteOpen({ ...career, tier: 'verein' }, 'zelt')).toBe(true);
  });

  it('ein freies Match im Zelt bringt den Druck des Orts mit', () => {
    const seats = [humanSeat('Du', 'owner'), botSeat('Opa Willi', 'willi', 0)];
    expect(pressureFor(defaultSave(), null, format, seats)).toEqual({ stage: STAGE.zelt });
    expect(pressureFor(defaultSave(), null, { mode: 'x01' }, seats)).toEqual({ stage: 0 });
  });

  it('bewertet eine Aufnahme nach Punkten', () => {
    expect([180, 100, 99, 60, 59, 26, 25, 0].map((score) => cheerOf(score, false, false))).toEqual([2, 2, 1, 1, 0, 0, -1, -1]);
    expect(cheerOf(0, true, false)).toBe(-1);
    // Ein Finish über Doppel 2 zählt wenig Punkte, gewinnt aber das Leg.
    expect(cheerOf(4, false, true)).toBe(2);
  });

  it('merkt sich je Platz nur die letzten beiden Aufnahmen', () => {
    let tent = firstTent(2);
    const moods = [2, 2, -1, -1, 0].map((cheer) => {
      tent = logVisit(tent, 0, cheer as 0);
      return tentMood({ format, tent }, 0);
    });
    expect(moods).toEqual([2, 2, 1, -2, -1]);
    expect(tentMood({ format, tent }, 1)).toBe(0);
    expect(tent[0]).toHaveLength(2);
  });

  it('gute Aufnahmen nehmen Druck, schwache machen Druck, und für beide Plätze gilt dasselbe', () => {
    const t = table();
    t.visit('T20', 'T20', 'S1');
    t.visit('S1', 'S1', 'S1');
    expect(t.state.tent).toEqual([[2], [-1]]);
    expect(loadOf(t.state, 0)?.raw).toBe(0);
    expect(loadOf(t.state, 1)).toMatchObject({ raw: STAGE.zelt + 7, why: ['stage', 'jeer'] });
    t.visit('S1', 'S1', 'S1');
    t.visit('S1', 'S1', 'S1');
    expect([tentLoad(t.state, 0), tentLoad(t.state, 1)]).toEqual([-7, 14]);
    expect(feltBy(t.state, 1, 'normal')).toBeGreaterThan(0.2);
  });

  it('auch Gegner spüren das Zelt, und anderswo ändert sich nichts', () => {
    const t = table();
    const bot = botSeat('Bruno', 'bruno', 0);
    const at = (tent: MatchState['tent']): number => nervesOf({ ...t.state, seats: [t.state.seats[0], bot], tent }, 1).felt;
    expect(at([[], [-1, -1]])).toBeGreaterThan(at([[], []]));
    expect(at([[], [2, 2]])).toBeLessThan(at([[], []]));
    const { tent: _tent, ...bare } = format;
    const plain = table(bare);
    plain.visit('S1', 'S1', 'S1');
    expect(plain.state.tent).toBeUndefined();
    expect(tentLoad(plain.state, 0)).toBe(0);
  });

  it('übersteht Speichern und Fortsetzen, Unsinn wird abgelehnt', () => {
    const t = table();
    t.visit('T20', 'T20', 'T20');
    const copy = JSON.parse(JSON.stringify(t.state)) as MatchState;
    expect(parseMatch(copy)?.tent).toEqual([[2], []]);
    expect(parseMatch({ ...copy, tent: undefined })).toBeNull();
    for (const bad of [[[2]], [[2, 2, 2], []], [[5], []], 'laut']) expect(isTentLog(bad, 2)).toBe(false);
  });
});
