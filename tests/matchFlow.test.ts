import { describe, expect, it } from 'vitest';
import { MISS_FIELD, aimPoint, fieldById } from '../src/game/rules/board';
import { bestRoute } from '../src/game/rules/checkout';
import { streamFor, type DartKey } from '../src/game/rules/rng';
import {
  MAX_BOT_VISITS,
  createMatch,
  dartKey,
  reduce,
  skipToHuman,
  timeLeftMs,
  watchdogMs,
  type FlowDeps,
  type FlowEffect,
  type FlowEvent,
  type FlowStep,
  type MatchState,
  type Phase,
  type SeatConfig
} from '../src/game/flow/matchFlow';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { CHALLENGE_LIMIT_MS, type ChallengeState } from '../src/game/flow/modes/challengeMode';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { CHALLENGE_FORMAT, PRACTICE_FORMAT, botSeat, engineFor, humanSeat, matchConfig, rematchConfig, x01Format } from '../src/game/flow/matchSetup';
import { settleLanding, type SettledThrow } from '../src/game/throw/settleLanding';
import { mulberry } from './helpers';

const LENA = humanSeat('Lena', 'owner');
const TOM = humanSeat('Tom', 'guest');
const BOT = botSeat('Bot', 'test');

const hit = (id: string, kind: SettledThrow['settled']['kind'] = 'stuck'): SettledThrow => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  const point = id === 'MISS' ? { x: 0, y: 200 } : aimPoint(id);
  return { aim: point, settled: { kind, field, score: kind === 'stuck' ? field.score : 0, point }, flightMs: 300, breakdown: null };
};

/** Einfacher Testgegner: zielt auf den Finish-Weg, sonst auf T20. */
const plan = (state: MatchState, key: DartKey): SettledThrow => {
  const mode = state.mode as X01State | null;
  const route = mode?.visit ? bestRoute(mode.visit.rest, 3 - key.dart, mode.cfg.out) : null;
  const aim = aimPoint(route?.darts[0] ?? 'T20');
  const skill = streamFor(key, 'skill');
  const raw = { x: aim.x + skill.gauss() * 9, y: aim.y + skill.gauss() * 9 };
  return { aim, settled: settleLanding(raw, state.stuck, { bounce: true }, streamFor(key, 'settle')), flightMs: 320, breakdown: null };
};

const depsFor = (format: MatchFormat, planBotDart: FlowDeps['planBotDart'] = plan): FlowDeps => ({ engine: engineFor(format.mode), planBotDart });

/** Hält Zustand, Regeln und alle bisherigen Effekte zusammen. */
const table = (format: MatchFormat, seats: SeatConfig[], seed = 1, starter = 0, deps = depsFor(format)) => {
  const cfg = matchConfig(format, seats, seed, starter);
  const t = {
    deps,
    state: createMatch(cfg, deps),
    effects: [] as FlowEffect[],
    take: (step: FlowStep): FlowEffect[] => {
      t.state = step.state;
      t.effects.push(...step.effects);
      return step.effects;
    },
    send: (...events: FlowEvent[]): FlowEffect[] => events.flatMap((ev) => t.take(reduce(t.state, ev, deps))),
    throwAt: (thrown: SettledThrow): FlowEffect[] => {
      const out = t.send({ t: 'holdStart' }, { t: 'release', settled: thrown });
      return [...out, ...t.send({ t: 'landed', throwId: t.state.throwId }, { t: 'continue' })];
    },
    throwAll: (...ids: string[]): void => ids.forEach((id) => t.throwAt(hit(id)))
  };
  return t;
};

const of = <T extends FlowEffect['t']>(effects: readonly FlowEffect[], t: T) =>
  effects.filter((e): e is Extract<FlowEffect, { t: T }> => e.t === t);
const rests = (state: MatchState): number[] => (state.mode as X01State).rests;
const scores = (effects: readonly FlowEffect[]): string[] =>
  of(effects, 'dartScored').map((e) => `${e.throwId}:${e.seat}:${e.dart.fieldId}:${e.verdict.kind}`);
const finals = ({ seat, unitsWon, stats, winner, throwId, visitNo, unitNo, mode }: MatchState) => ({ seat, unitsWon, stats, winner, throwId, visitNo, unitNo, mode });
const roundTrip = (state: MatchState): MatchState => JSON.parse(JSON.stringify(state)) as MatchState;

const PHASES: Phase[] = ['intro', 'handover', 'aiming', 'botAiming', 'flight', 'landed', 'visitEnd', 'unitEnd', 'result', 'aborted'];

describe('Aufnahme eines Spielers', () => {
  it('legt den Wurf beim Loslassen fest und zählt erst bei der Landung', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    expect(t.state.phase).toBe('intro');
    t.send({ t: 'start' }, { t: 'holdStart' });
    const settled = hit('T20');
    expect(t.send({ t: 'release', settled })).toEqual([
      { t: 'fly', throwId: 1, settled, bot: false },
      { t: 'phase', phase: 'flight' }
    ]);
    expect(t.state).toMatchObject({ phase: 'flight', pending: settled, holding: false });
    expect(rests(t.state)).toEqual([301]);
    expect(t.state.stats[0].darts).toBe(0);

    const before = t.state;
    t.send({ t: 'landed', throwId: 2 }, { t: 'continue' });
    expect(t.state).toBe(before);
    const effects = t.send({ t: 'landed', throwId: 1 });
    expect(of(effects, 'dartScored')).toEqual([
      { t: 'dartScored', seat: 0, throwId: 1, verdict: { kind: 'scored' }, dart: { fieldId: 'T20', points: 60, isDouble: false, bounced: false }, settled, couldFinish: false }
    ]);
    expect(t.state).toMatchObject({ phase: 'landed', pending: null, stuck: [settled.settled.point], outcome: { verdict: { kind: 'scored' } } });
    expect(rests(t.state)).toEqual([241]);
    t.send({ t: 'continue' });
    expect(t.state).toMatchObject({ phase: 'aiming', dartInVisit: 1, outcome: null });
  });

  it('schließt nach drei Darts ab und räumt erst danach die Scheibe', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    t.send({ t: 'start' });
    t.throwAt(hit('T20'));
    t.throwAt(hit('S5', 'bounce'));
    const effects = t.throwAt(hit('S5'));
    expect(of(effects, 'visitClosed')).toEqual([{ t: 'visitClosed', seat: 0, score: 65, bust: false }]);
    expect(t.state).toMatchObject({ phase: 'visitEnd', visitNo: 0, stats: [{ darts: 3, points: 65, bounces: 1, visits: 1, busts: 0 }] });
    expect(t.state.visitDarts).toHaveLength(3);
    // Der Abpraller steckt nicht.
    expect(t.state.stuck).toHaveLength(2);
    expect(t.send({ t: 'continue' })).toEqual([{ t: 'clearDarts' }, { t: 'phase', phase: 'aiming' }]);
    expect(t.state).toMatchObject({ visitNo: 1, dartInVisit: 0, stuck: [], visitDarts: [] });
  });

  it('nimmt beim Überwerfen die Punkte der Aufnahme zurück', () => {
    const t = table(x01Format(170, 'double'), [LENA]);
    t.send({ t: 'start' });
    t.throwAll('T20', 'T20', 'S20');
    t.send({ t: 'continue' });
    t.throwAll('S10');
    const effects = t.throwAt(hit('T20'));
    expect(of(effects, 'visitClosed')).toEqual([{ t: 'visitClosed', seat: 0, score: 0, bust: true }]);
    expect(t.state).toMatchObject({ phase: 'visitEnd', outcome: { verdict: { kind: 'bust', reason: 'over' } } });
    expect(t.state.stats[0]).toEqual({ darts: 5, points: 140, busts: 1, bounces: 0, visits: 2 });
    expect(rests(t.state)).toEqual([30]);
  });

  it('ein abgebrochenes Ausholen zählt nichts und behält den Schlüssel des Darts', () => {
    const t = table(x01Format(301, 'double'), [LENA], 99);
    t.send({ t: 'start' });
    const key = dartKey(t.state);
    expect(key).toEqual({ matchSeed: 99, leg: 0, visit: 0, seat: 0, dart: 0 });
    t.send({ t: 'holdStart' }, { t: 'holdCancel' });
    expect(t.state).toMatchObject({ phase: 'aiming', holding: false, throwId: 0 });
    expect(dartKey(t.state)).toEqual(key);
    const before = t.state;
    t.send({ t: 'release', settled: hit('T20') });
    expect(t.state).toBe(before);
  });
});

describe('Legs und Wechsel', () => {
  it('wechselt den Anwurf je Leg und zeigt die Übergabe zu Beginn und wenn das Gerät wandert', () => {
    const t = table(x01Format(170, 'double', 2), [LENA, TOM]);
    t.send({ t: 'start' });
    expect(t.state).toMatchObject({ phase: 'handover', seat: 0 });
    t.send({ t: 'continue' });
    expect(t.state).toMatchObject({ phase: 'aiming', seat: 0 });
    t.throwAll('S1', 'S1', 'S1');
    t.send({ t: 'continue' });
    expect(t.state).toMatchObject({ phase: 'handover', seat: 1 });
    t.send({ t: 'continue' });
    t.throwAll('T20', 'T20', 'D25');
    expect(t.state).toMatchObject({ phase: 'unitEnd', unitsWon: [0, 1], unitDarts: [3, 3], winner: null });
    // Tom hat zuletzt geworfen und beginnt auch das nächste Leg.
    t.send({ t: 'continue' });
    expect(t.state).toMatchObject({ phase: 'aiming', seat: 1, starter: 1, unitNo: 1, visitNo: 0, unitDarts: [0, 0] });
    expect(rests(t.state)).toEqual([170, 170]);
    const effects: FlowEffect[] = [];
    for (const id of ['T20', 'T20', 'D25']) effects.push(...t.throwAt(hit(id)));
    expect(effects.slice(-4)).toEqual([
      { t: 'visitClosed', seat: 1, score: 170, bust: false },
      { t: 'unitWon', seat: 1, darts: 3 },
      { t: 'matchWon', seat: 1 },
      { t: 'phase', phase: 'result' }
    ]);
    expect(t.state).toMatchObject({ phase: 'result', winner: 1, unitsWon: [0, 2] });
    expect(rematchConfig(t.state, 5)).toMatchObject({ starter: 1, seed: 5, seats: [LENA, TOM] });
  });

  it('übergibt auch bei der Revanche erst dem, der beginnt', () => {
    const first = table(x01Format(170, 'double'), [LENA, TOM]);
    first.send({ t: 'start' }, { t: 'continue' });
    first.throwAll('T20', 'T20', 'D25');
    expect(first.state).toMatchObject({ phase: 'result', winner: 0 });
    const { format, seats, seed, starter } = rematchConfig(first.state, 5);
    const second = table(format, seats, seed, starter);
    second.send({ t: 'tick', dtMs: 6000 }, { t: 'holdStart' });
    expect(second.state).toMatchObject({ phase: 'handover', seat: 1, holding: false });
  });

  it('ein für eine Phase bestimmtes Weiter überspringt nie die nächste', () => {
    const t = table(x01Format(170, 'double'), [LENA, TOM]);
    t.send({ t: 'start' }, { t: 'continue', phase: 'handover' });
    t.throwAll('S1', 'S1', 'S1');
    t.send({ t: 'continue', phase: 'visitEnd' });
    const card = t.state;
    expect(card).toMatchObject({ phase: 'handover', seat: 1 });
    expect(t.send({ t: 'continue', phase: 'visitEnd' })).toEqual([]);
    expect(t.state).toBe(card);
    t.send({ t: 'continue', phase: 'handover' });
    expect(t.state.phase).toBe('aiming');
  });

  it('zeigt gegen Bots und allein nie eine Übergabe', () => {
    for (const seats of [[LENA], [LENA, BOT], [BOT, LENA], [BOT, BOT]]) {
      const t = table(x01Format(170, 'single', 3), seats);
      const starters: number[] = [];
      for (let i = 0; i < 20000 && t.state.phase !== 'result'; i += 1) {
        const effects = t.state.phase === 'aiming' ? t.throwAt(plan(t.state, dartKey(t.state))) : t.send({ t: 'tick', dtMs: 10000 });
        if (of(effects, 'unitWon').length) starters.push(t.state.starter);
      }
      expect(t.state.phase).toBe('result');
      expect(of(t.effects, 'phase').some((e) => e.phase === 'handover')).toBe(false);
      starters.forEach((starter, leg) => expect(starter).toBe(seats.length === 2 ? leg % 2 : 0));
      expect(rematchConfig(t.state, 5).starter).toBe(seats.length === 2 ? 1 : 0);
    }
  });
});

describe('Wächter und Bots', () => {
  it('jede Phase läuft von selbst weiter oder wartet auf den Spieler', () => {
    const base = createMatch(matchConfig(x01Format(501, 'double'), [LENA, BOT], 1), depsFor(x01Format(501, 'double')));
    for (const phase of PHASES) {
      const limit = watchdogMs({ ...base, phase });
      if (['aiming', 'handover', 'result', 'aborted'].includes(phase)) expect(limit, phase).toBeNull();
      else expect(limit, phase).toBeGreaterThan(0);
    }
  });

  it('meldet den Wächter und wertet auch ohne Landesignal', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    t.send({ t: 'start' }, { t: 'holdStart' }, { t: 'release', settled: hit('T20') });
    expect(t.send({ t: 'tick', dtMs: 1199 })).toEqual([]);
    const effects = t.send({ t: 'tick', dtMs: 1 });
    expect(effects.map((e) => e.t)).toEqual(['watchdog', 'dartScored', 'phase']);
    const before = t.state;
    t.send({ t: 'landed', throwId: 1 });
    expect(t.state).toBe(before);
    expect(t.state.stats[0].points).toBe(60);
  });

  it('plant den Wurf des Bots vor dem Zielen mit dem Schlüssel des Darts', () => {
    const keys: DartKey[] = [];
    const format = x01Format(501, 'double');
    const t = table(format, [BOT, LENA], 77, 0, depsFor(format, (state, key) => {
      keys.push(key);
      expect(state.stuck).toHaveLength(key.dart);
      return hit('T20');
    }));
    t.send({ t: 'start' });
    expect(t.state).toMatchObject({ phase: 'botAiming', pending: hit('T20') });
    expect(t.send({ t: 'holdStart' }, { t: 'release', settled: hit('S1') })).toEqual([]);
    expect(t.send({ t: 'continue' })[0]).toMatchObject({ t: 'fly', throwId: 1, bot: true });
    t.take(skipToHuman(t.state, t.deps));
    expect(t.state).toMatchObject({ phase: 'aiming', seat: 1 });
    expect(keys).toEqual([0, 1, 2].map((dart) => ({ matchSeed: 77, leg: 0, visit: 0, seat: 0, dart })));
  });

  it('1000 Bot-Matches enden nur mit Ticks genauso wie mit Landesignalen', { timeout: 20000 }, () => {
    for (let seed = 0; seed < 1000; seed += 1) {
      const format = x01Format(170, seed % 2 ? 'double' : 'single', 1 + (seed % 2));
      const [ticks, events] = [table(format, [BOT, BOT], seed), table(format, [BOT, BOT], seed)];
      while (ticks.state.phase !== 'result') ticks.send({ t: 'tick', dtMs: 10000 });
      while (events.state.phase !== 'result') events.send(events.state.phase === 'flight' ? { t: 'landed', throwId: events.state.throwId } : { t: 'continue' });
      expect(ticks.state.winner).not.toBeNull();
      expect(finals(ticks.state)).toEqual(finals(events.state));
      expect(scores(ticks.effects)).toEqual(scores(events.effects));
    }
  });

  it('beendet ein endloses Bot-Leg nach 200 Aufnahmen für den kleineren Rest', () => {
    const format = x01Format(501, 'double');
    const lazy = depsFor(format, (_state, key) => hit(key.seat === 1 && key.visit === 1 && key.dart === 0 ? 'S20' : 'MISS'));
    const t = table(format, [BOT, BOT], 1, 0, lazy);
    t.take(skipToHuman(t.state, lazy));
    expect(t.state).toMatchObject({ phase: 'result', winner: 1, visitNo: MAX_BOT_VISITS - 1 });
    expect(rests(t.state)).toEqual([501, 481]);

    const practice = table(PRACTICE_FORMAT, [BOT]);
    practice.take(skipToHuman(practice.state, practice.deps));
    expect(practice.state).toMatchObject({ phase: 'result', winner: null });

    const human = table(format, [LENA, BOT], 1, 0, lazy);
    human.send({ t: 'start' });
    for (let i = 0; i < 2 * MAX_BOT_VISITS; i += 1) {
      human.throwAll('MISS', 'MISS', 'MISS');
      human.take(skipToHuman(human.state, lazy));
    }
    expect(human.state.phase).toBe('aiming');
  });
});

describe('Vorspulen', () => {
  it('liefert dieselben Würfe wie das normale Abspielen und zeigt keine Flüge mehr', () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const format = x01Format(301, 'double', 2);
      const [normal, quick] = [table(format, [LENA, BOT], seed), table(format, [LENA, BOT], seed)];
      const random = mulberry(seed);
      while (normal.state.phase !== 'result') {
        if (normal.state.phase === 'aiming') normal.throwAt(plan(normal.state, dartKey(normal.state)));
        else normal.send({ t: 'tick', dtMs: 700 });
      }
      while (quick.state.phase !== 'result') {
        if (quick.state.phase === 'aiming') {
          quick.send({ t: 'holdStart' }, { t: 'release', settled: plan(quick.state, dartKey(quick.state)) });
        }
        if (random() < 0.5) quick.send({ t: 'tick', dtMs: 5000 });
        const step = skipToHuman(quick.state, quick.deps);
        expect(of(step.effects, 'fly')).toEqual([]);
        expect(of(step.effects, 'phase').length).toBeLessThanOrEqual(1);
        quick.take(step);
        expect(['aiming', 'unitEnd', 'result']).toContain(quick.state.phase);
      }
      expect(scores(quick.effects)).toEqual(scores(normal.effects));
      expect(finals(quick.state)).toEqual(finals(normal.state));
    }
  });

  it('tut nichts, solange der Spieler dran oder das Match pausiert ist', () => {
    const t = table(x01Format(301, 'double'), [BOT, LENA]);
    t.send({ t: 'start' }, { t: 'pause' });
    expect(skipToHuman(t.state, t.deps)).toEqual({ state: t.state, effects: [] });
    t.send({ t: 'resume' });
    t.take(skipToHuman(t.state, t.deps));
    expect(skipToHuman(t.state, t.deps).state).toBe(t.state);
  });
});

describe('Pause und Abbruch', () => {
  it('bricht beim Pausieren das Ausholen ab und nimmt den alten Griff nicht mehr an', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    t.send({ t: 'start' }, { t: 'holdStart' });
    expect(t.send({ t: 'pause' })).toEqual([{ t: 'cancelHold' }]);
    expect(t.state).toMatchObject({ phase: 'aiming', paused: true, holding: false });
    const paused = t.state;
    t.send({ t: 'pause' }, { t: 'tick', dtMs: 9000 }, { t: 'holdStart' }, { t: 'continue' });
    expect(t.state).toBe(paused);
    t.send({ t: 'resume' }, { t: 'release', settled: hit('T20') });
    expect(t.state).toMatchObject({ phase: 'aiming', paused: false, throwId: 0 });
  });

  it('friert Flug und Challenge-Zeit ein', () => {
    const t = table(CHALLENGE_FORMAT, [LENA]);
    t.send({ t: 'start' }, { t: 'tick', dtMs: 1000 }, { t: 'pause' }, { t: 'tick', dtMs: CHALLENGE_LIMIT_MS });
    expect(timeLeftMs(t.state, t.deps.engine)).toBe(CHALLENGE_LIMIT_MS - 1000);
    t.send({ t: 'resume' }, { t: 'holdStart' }, { t: 'release', settled: hit('S1') }, { t: 'tick', dtMs: 500 }, { t: 'pause' }, { t: 'tick', dtMs: 5000 });
    expect(t.state).toMatchObject({ phase: 'flight', phaseMs: 500, clockMs: 1000 });
  });

  it('wertet nach einem Abbruch im Flug nichts mehr', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    t.send({ t: 'start' }, { t: 'holdStart' }, { t: 'release', settled: hit('T20') }, { t: 'abort' });
    expect(t.state).toMatchObject({ phase: 'aborted', pending: null });
    const end = t.state;
    t.send({ t: 'landed', throwId: 1 }, { t: 'tick', dtMs: 9000 }, { t: 'continue' }, { t: 'abort' });
    expect(t.state).toBe(end);
    expect(of(t.effects, 'dartScored')).toEqual([]);
    expect(t.state.stats[0].darts).toBe(0);
  });

  it('behält einen schon gezeigten Sieg, auch wenn der Spieler sofort geht', () => {
    const checkout = (legs: number) => {
      const t = table(x01Format(170, 'double', legs), [LENA, BOT]);
      t.send({ t: 'start' });
      t.throwAll('T20', 'T20');
      t.send({ t: 'holdStart' }, { t: 'release', settled: hit('D25') }, { t: 'landed', throwId: 3 }, { t: 'pause' });
      return { t, effects: t.send({ t: 'abort' }) };
    };
    const match = checkout(1);
    expect(match.effects.map((e) => e.t)).toEqual(['visitClosed', 'unitWon', 'matchWon', 'phase']);
    expect(match.t.state).toMatchObject({ phase: 'result', paused: false, winner: 0, unitsWon: [1, 0] });

    const leg = checkout(2);
    expect(leg.effects.map((e) => e.t)).toEqual(['visitClosed', 'unitWon', 'phase']);
    expect(leg.t.state).toMatchObject({ phase: 'aborted', winner: null, unitsWon: [1, 0] });
  });

  it('lässt sich auch aus der Pause heraus abbrechen', () => {
    const t = table(x01Format(301, 'double'), [LENA]);
    t.send({ t: 'pause' }, { t: 'abort' });
    expect(t.state).toMatchObject({ phase: 'aborted', paused: false });
  });
});

describe('Challenge im Ablauf', () => {
  const target = (state: MatchState): string => (state.mode as ChallengeState).target;

  it('wertet einen Dart, der vor Ablauf der Zeit losgelassen wurde', () => {
    const t = table(CHALLENGE_FORMAT, [LENA], 4);
    t.send({ t: 'start' }, { t: 'tick', dtMs: CHALLENGE_LIMIT_MS - 1 }, { t: 'holdStart' }, { t: 'release', settled: hit(target(t.state)) });
    t.send({ t: 'tick', dtMs: 600 }, { t: 'tick', dtMs: 600 });
    expect(t.state).toMatchObject({ phase: 'landed', clockMs: 0, mode: { streak: 1 } });
    t.send({ t: 'continue' });
    expect(timeLeftMs(t.state, t.deps.engine)).toBe(CHALLENGE_LIMIT_MS);
  });

  it('endet mit der Zeit, auch mitten im Ausholen und mit angefangener Aufnahme', () => {
    const t = table(CHALLENGE_FORMAT, [LENA], 4);
    t.send({ t: 'start' });
    t.throwAll('MISS');
    t.send({ t: 'holdStart' });
    expect(t.send({ t: 'tick', dtMs: CHALLENGE_LIMIT_MS })).toEqual([
      { t: 'timeUp', seat: 0 },
      { t: 'visitClosed', seat: 0, score: 0, bust: false },
      { t: 'cancelHold' },
      { t: 'phase', phase: 'result' }
    ]);
    expect(t.state).toMatchObject({ phase: 'result', winner: null, mode: { streak: 0 } });
  });

  it('endet nach neun verfehlten Darts', () => {
    const t = table(CHALLENGE_FORMAT, [LENA], 4);
    t.send({ t: 'start' });
    for (let visit = 0; visit < 3; visit += 1) {
      expect(t.state.phase).toBe('aiming');
      t.throwAll('MISS', 'MISS', 'MISS');
      t.send({ t: 'continue' });
    }
    expect(t.state).toMatchObject({ phase: 'result', stats: [{ darts: 9, visits: 3 }] });
  });
});

describe('Zufällige Ereignisse', () => {
  const FORMATS: { format: MatchFormat; seats: SeatConfig[] }[] = [
    { format: x01Format(170, 'single', 2), seats: [LENA, BOT] },
    { format: x01Format(170, 'double', 1), seats: [LENA, TOM] },
    { format: PRACTICE_FORMAT, seats: [LENA] },
    { format: CHALLENGE_FORMAT, seats: [LENA] }
  ];

  const randomEvent = (state: MatchState, random: () => number): FlowEvent => {
    const pick = Math.floor(random() * 24);
    if (pick < 5) return { t: 'tick', dtMs: random() * 4000 };
    if (pick < 9) return { t: 'continue' };
    if (pick < 13) return { t: 'holdStart' };
    if (pick < 17) return { t: 'release', settled: plan(state, dartKey(state)) };
    if (pick < 20) return { t: 'landed', throwId: Math.max(0, state.throwId - Math.floor(random() * 3)) };
    if (pick === 20) return { t: 'holdCancel' };
    if (pick === 21) return { t: 'start' };
    if (pick === 22) return random() < 0.01 ? { t: 'abort' } : { t: 'pause' };
    return { t: 'resume' };
  };

  it('werfen nie, werten keinen Wurf doppelt und laufen nach JSON in jeder Phase gleich weiter', () => {
    const seen = new Set<Phase>();
    const events = new Set<string>();
    for (let seed = 1; seed <= 160; seed += 1) {
      const { format, seats } = FORMATS[seed % FORMATS.length];
      const random = mulberry(seed);
      const t = table(format, seats, seed);
      for (let i = 0; i < 400; i += 1) {
        const before = t.state;
        const event = randomEvent(before, random);
        const text = JSON.stringify(before);
        t.send(event);
        events.add(event.t);
        seen.add(t.state.phase);
        // Der alte Zustand bleibt unberührt und reicht allein zum Weiterspielen.
        // expect kostet je Aufruf viel, bei 128.000 Vergleichen also nur bei einer Abweichung.
        const after = JSON.stringify(before);
        if (after !== text) expect(after).toBe(text);
        const copy = JSON.stringify(reduce(roundTrip(before), event, t.deps).state);
        const own = JSON.stringify(t.state);
        if (copy !== own) expect(copy).toBe(own);
      }
      const ids = of(t.effects, 'dartScored').map((e) => e.throwId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBe(t.state.stats.reduce((total, s) => total + s.darts, 0));
      expect(t.state.stats.every((s) => s.points >= 0)).toBe(true);
    }
    expect([...seen].sort()).toEqual([...PHASES].sort());
    expect(events.size).toBe(10);
  });

  it('passt ein Ereignis nicht zur Phase, bleibt derselbe Zustand', () => {
    const format = x01Format(301, 'double');
    const base = { ...createMatch(matchConfig(format, [LENA, TOM], 1), depsFor(format)), pending: hit('T20'), throwId: 1 };
    const legal: Record<Phase, FlowEvent['t'][]> = {
      intro: ['start', 'continue'],
      handover: ['continue'],
      aiming: ['holdStart'],
      botAiming: ['continue'],
      flight: ['landed'],
      landed: ['continue'],
      visitEnd: ['continue'],
      unitEnd: ['continue'],
      result: [],
      aborted: []
    };
    const all: FlowEvent[] = [
      { t: 'start' }, { t: 'continue' }, { t: 'holdStart' }, { t: 'holdCancel' },
      { t: 'release', settled: hit('T20') }, { t: 'landed', throwId: 1 }, { t: 'resume' }, { t: 'tick', dtMs: 0 }
    ];
    for (const phase of PHASES) {
      const state: MatchState = { ...base, phase, outcome: { verdict: { kind: 'scored' }, visitOver: false, unitWonBy: null, sessionOver: false } };
      for (const event of all) {
        const step = reduce(state, event, depsFor(format));
        const ignored = step.state === state && step.effects.length === 0;
        expect(ignored, `${phase} ${event.t}`).toBe(!legal[phase].includes(event.t));
      }
    }
  });
});
