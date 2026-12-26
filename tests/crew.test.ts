import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { emptied, record, startRecorder } from '../src/game/career/stats';
import { createMatch, dartKey, reduce, sharesDevice, skipToHuman, type FlowDeps, type FlowEffect, type MatchState, type SeatConfig } from '../src/game/flow/matchFlow';
import { COUNT_UP_FORMAT, bestKey, botSeat, engineFor, humanSeat, matchConfig, rematchConfig, scoreKey, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import type { CountUpState } from '../src/game/flow/modes/countUpMode';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { MISS_FIELD, SOFT, fieldById } from '../src/game/rules/board';
import { bestRoute, canFinish } from '../src/game/rules/checkout';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave } from '../src/game/save/schema';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { crewSeats, defaultChoice, namesOf } from '../src/ui/screens/setup';
import { hudModel, matchTitle } from '../src/ui/hud/matchView';

const P = [humanSeat('Du', 'owner'), humanSeat('Tom', 'guest'), humanSeat('Ben', 'guest2'), humanSeat('Ida', 'guest3')];
const soft = (format: MatchFormat): MatchFormat => ({ ...format, board: 'soft' });
const COUNT_UP = soft(COUNT_UP_FORMAT);

const hit = (id: string, at?: { x: number; y: number }): SettledThrow => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  const point = at ?? (id === 'MISS' ? { x: 0, y: 230 } : SOFT.aimPoint(id));
  return { aim: point, settled: { kind: 'stuck', field, score: field.score, point }, flightMs: 300, breakdown: null };
};

const table = (format: MatchFormat, seats: SeatConfig[], seed = 1, starter = 0) => {
  const deps: FlowDeps = { engine: engineFor(format.mode), planBotDart };
  const t = {
    deps,
    state: createMatch(matchConfig(format, seats, seed, starter), deps),
    effects: [] as FlowEffect[],
    send(...events: Parameters<typeof reduce>[1][]) {
      for (const event of events) {
        const step = reduce(t.state, event, deps);
        t.state = step.state;
        t.effects.push(...step.effects);
      }
      return t;
    },
    /** Wirft und geht danach so weit, bis wieder jemand zielt. */
    throws(...darts: SettledThrow[]) {
      for (const settled of darts) {
        while (['handover', 'visitEnd', 'unitEnd', 'landed', 'intro'].includes(t.state.phase)) t.send(t.state.phase === 'intro' ? { t: 'start' } : { t: 'continue' });
        t.send({ t: 'holdStart' }, { t: 'release', settled }, { t: 'landed', throwId: t.state.throwId + 1 });
        t.send({ t: 'continue', phase: 'landed' });
      }
      return t;
    }
  };
  return t;
};

/** Spielt ein Match nur mit Bots bis zum Ende. */
const play = (format: MatchFormat, seats: SeatConfig[], seed: number): MatchState => {
  const deps: FlowDeps = { engine: engineFor(format.mode), planBotDart };
  let state = createMatch(matchConfig(format, seats, seed), deps);
  for (let i = 0; state.phase !== 'result'; i += 1) {
    if (i > 20) throw new Error(`hängt in ${state.phase}`);
    state = skipToHuman(state, deps).state;
  }
  return state;
};

const RIVAL_IDS = ['kalle', 'rex', 'mia', 'heinz'];
const bots = (n: number): SeatConfig[] => RIVAL_IDS.slice(0, n).map((id) => botSeat(id, id));

describe('Reihum mit bis zu vier Plätzen', () => {
  it('gibt das Gerät an jeden weiter und fängt danach wieder vorn an', () => {
    const t = table(COUNT_UP, P);
    const order: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      t.throws(hit('S1'), hit('S1'), hit('S1'));
      order.push(t.state.seat);
    }
    expect(order).toEqual([0, 1, 2, 3, 0]);
    expect(t.effects.filter((e) => e.t === 'phase' && e.phase === 'handover')).toHaveLength(5);
  });

  it('übergibt nur an Menschen, und nur wenn sich mehrere das Gerät teilen', () => {
    expect(sharesDevice({ seats: [P[0], ...bots(3)] })).toBe(false);
    const t = table(x01Format(301, 'single'), [P[0], ...bots(2)]);
    t.throws(hit('S1'), hit('S1'), hit('S1'));
    t.send({ t: 'continue' });
    expect(t.state).toMatchObject({ seat: 1, phase: 'botAiming' });
  });

  it('lässt bei der Revanche unter Menschen den Nächsten beginnen', () => {
    const t = table(COUNT_UP, P.slice(0, 3), 1, 2);
    expect(rematchConfig(t.state, 9).starter).toBe(0);
    const solo = table(COUNT_UP, [P[0], ...bots(2)], 1, 0);
    expect(rematchConfig(solo.state, 9).starter).toBe(0);
  });

  it('lädt gespeicherte Matches zu zweit und zu viert', () => {
    const four = table(COUNT_UP, P).throws(hit('T20'), hit('S1'));
    const round = parseMatch(JSON.parse(JSON.stringify(four.state)));
    expect(round).toMatchObject({ seat: 0, seats: P });
    expect(parseMatch({ ...four.state, seat: 4 })).toBeNull();
    expect(parseMatch({ ...four.state, seats: [...P, P[0]] })).toBeNull();
    expect(parseMatch({ ...four.state, playoff: { seats: [0, 7], mm: [null, null], round: 1 } })).toBeNull();
  });
});

describe('Doppel-In und Master-Out', () => {
  it('zählt erst ab dem ersten Doppel, und das schon mit', () => {
    const t = table(soft({ ...x01Format(501, 'single'), in: 'double' }), [P[0]]).throws(hit('T20'), hit('D16'), hit('S20'));
    const mode = t.state.mode as X01State;
    expect(mode.rests).toEqual([501 - 32 - 20]);
    expect(t.state.stats[0]).toMatchObject({ darts: 3, points: 52 });
    expect(t.effects.filter((e) => e.t === 'dartScored').map((e) => (e as { verdict: { kind: string } }).verdict.kind)).toEqual(['miss', 'hit', 'scored']);
  });

  it('beendet die Aufnahme auch ohne Doppel nach drei Darts', () => {
    const t = table({ ...x01Format(301, 'double'), in: 'double' }, [P[0]]).throws(hit('T20'), hit('S5'), hit('S1'));
    expect(t.state).toMatchObject({ phase: 'visitEnd', stats: [{ darts: 3, points: 0, visits: 1 }] });
  });

  it('erlaubt mit Master-Out auch ein Triple zum Schluss, aber kein einfaches Feld', () => {
    expect(bestRoute(60, 1, 'master')?.darts).toEqual(['T20']);
    expect(canFinish(180, 3, 'master')).toBe(true);
    expect(canFinish(180, 3, 'double')).toBe(false);
    expect(canFinish(19, 1, 'master')).toBe(false);
    const t = table(x01Format(170, 'master'), [P[0]]).throws(hit('T20'), hit('T20'), hit('S20'));
    t.throws(hit('S10'), hit('S20'));
    expect((t.effects.filter((e) => e.t === 'dartScored').pop() as { verdict: unknown }).verdict).toEqual({ kind: 'bust', reason: 'noMaster' });
    const won = table(x01Format(170, 'master'), [P[0]]).throws(hit('T20'), hit('T20'), hit('S2'));
    won.throws(hit('T16'));
    expect(won.state).toMatchObject({ phase: 'result', winner: 0 });
  });

  it('trennt die Bestwerte', () => {
    expect(bestKey(soft({ ...x01Format(701, 'master'), in: 'double' }))).toBe('x01:701:master:in:soft');
    expect(bestKey(x01Format(501, 'double'))).toBe('x01:501:double');
    expect(scoreKey(COUNT_UP)).toBe('countup:soft');
    expect(scoreKey({ mode: 'finish', legsToWin: 1 })).toBe('finish');
    expect(matchTitle({ format: soft({ ...x01Format(701, 'master'), in: 'double' }) })).toBe('E-701 · Doppel-In · Master-Out');
  });

  it('verbucht Punkte vor dem Öffnen nicht in der Statistik', () => {
    const t = table(soft({ ...x01Format(501, 'single'), in: 'double' }), [P[0]]);
    const rec = startRecorder(t.state, { day: '2026-12-26', goalId: null, assist: 'normal' });
    t.throws(hit('T20'), hit('T20'), hit('T20'));
    const end = t.effects.reduce((r, e) => record(r, e), rec!);
    expect(end.tally.stats).toMatchObject({ darts: 3, points: 0, count180: 0 });
    expect(emptied(end).tally.stats.darts).toBe(0);
  });
});

describe('Count-Up und Stechen', () => {
  const visits = (t: ReturnType<typeof table>, n: number, field: (seat: number) => string): void => {
    for (let i = 0; i < n; i += 1) {
      while (t.state.phase !== 'aiming') t.send(t.state.phase === 'intro' ? { t: 'start' } : { t: 'continue' });
      const id = field(t.state.seat);
      t.throws(hit(id), hit(id), hit(id));
    }
  };

  it('spielt acht Runden, die höchste Summe gewinnt', () => {
    const t = table(COUNT_UP, P.slice(0, 3));
    visits(t, 24, (seat) => ['S20', 'T20', 'S1'][seat]);
    expect(t.state).toMatchObject({ phase: 'result', winner: 1 });
    expect((t.state.mode as CountUpState).points).toEqual([480, 1440, 24]);
  });

  it('endet allein ohne Sieger', () => {
    const t = table(COUNT_UP, [P[0]]);
    visits(t, 8, () => 'S20');
    expect(t.state).toMatchObject({ phase: 'result', winner: null });
  });

  it('entscheidet einen Gleichstand mit je einem Dart aufs Bull', () => {
    const t = table(COUNT_UP, P.slice(0, 3));
    visits(t, 24, (seat) => ['S20', 'S1', 'S20'][seat]);
    expect(t.state).toMatchObject({ phase: 'visitEnd', playoff: { seats: [0, 2], round: 1 } });
    const before = t.state.stats;
    t.throws(hit('S25', { x: 15, y: 0 }));
    expect(t.state).toMatchObject({ phase: 'visitEnd', seat: 0 });
    t.throws(hit('D25', { x: 3, y: 0 }));
    expect(t.state).toMatchObject({ phase: 'result', winner: 2 });
    // Der Dart zählt weder als Wurf noch als Punkt.
    expect(t.state.stats).toEqual(before);
    expect(t.effects.filter((e) => e.t === 'playoffDart').map((e) => (e as { mm: number }).mm)).toEqual([15, 3]);
    expect(hudModel(t.state).sides.map(({ note }) => note)).toEqual(['15 mm', expect.any(String), '3 mm']);
  });

  it('wiederholt das Stechen bei gleichem Abstand nur mit den Besten', () => {
    const t = table(COUNT_UP, P.slice(0, 3));
    visits(t, 24, () => 'S20');
    t.throws(hit('S25', { x: 10, y: 0 }), hit('S25', { x: 20, y: 0 }), hit('S25', { x: 0, y: 10 }));
    expect(t.state.playoff).toMatchObject({ seats: [0, 2], round: 2, mm: [null, null] });
    t.throws(hit('MISS'), hit('S20'));
    expect(t.state.winner).toBe(2);
  });

  it('läuft aus jedem gespeicherten Stand des Stechens weiter', () => {
    const t = table(COUNT_UP, P.slice(0, 2));
    visits(t, 16, () => 'S20');
    t.throws(hit('S25', { x: 10, y: 0 }));
    const loaded = parseMatch(JSON.parse(JSON.stringify(t.state)));
    expect(loaded).toMatchObject({ playoff: { seats: [0, 1], round: 1 } });
    t.state = loaded as MatchState;
    t.throws(hit('D25', { x: 1, y: 0 }));
    expect(t.state.winner).toBe(1);
  });
});

describe('Simulierte Runden', () => {
  it.each([
    ['Count-Up zu viert', COUNT_UP, 4, 250],
    ['E-501 zu dritt', soft(x01Format(501, 'single')), 3, 100],
    ['E-301 mit Doppel-In und Master-Out', soft({ ...x01Format(301, 'master'), in: 'double' }), 2, 150]
  ] as const)('%s kommt immer zu einem Ende', (_name, format, n, games) => {
    const wins = new Array<number>(n).fill(0);
    for (let seed = 1; seed <= games; seed += 1) {
      const { winner } = play(format, bots(n), seed);
      expect(winner).not.toBeNull();
      wins[winner as number] += 1;
    }
    // Rex ist der Stärkste und muss das auch zeigen.
    expect(wins.indexOf(Math.max(...wins))).toBe(1);
  }, 60_000);

  it('jeder Bot wirft im Stechen aufs Bull', () => {
    const t = table(COUNT_UP, bots(2));
    const state: MatchState = { ...t.state, playoff: { seats: [0, 1], mm: [null, null], round: 1 } };
    const { aim } = planBotDart(state, dartKey(state));
    expect(Math.hypot(aim.x, aim.y)).toBeLessThan(1);
  });
});

describe('Auswahl und Profile', () => {
  it('legt fehlende Mitspieler beim Laden an', () => {
    const old = JSON.parse(JSON.stringify(defaultSave())) as Record<string, unknown>;
    delete old.guest2;
    delete old.guest3;
    const save = parseSave(old);
    expect(save).toMatchObject({ version: 2, guest2: { name: 'Gast 2' }, guest3: { name: 'Gast 3' } });
  });

  it('baut die Plätze aus der Auswahl', () => {
    const names = namesOf(defaultSave());
    const { crew } = defaultChoice().arcade;
    expect(crewSeats({ ...crew, kind: 'solo' }, 0, names)).toHaveLength(1);
    expect(crewSeats({ ...crew, kind: 'people', people: 4 }, 0, names).map(({ profile }) => profile)).toEqual(['owner', 'guest', 'guest2', 'guest3']);
    expect(crewSeats({ ...crew, rivals: ['mia', 'rex', 'kalle'] }, 15, names).map(({ rivalId, strengthOffset }) => [rivalId, strengthOffset])).toEqual([[null, 0], ['mia', 15], ['rex', 15], ['kalle', 15]]);
  });
});
