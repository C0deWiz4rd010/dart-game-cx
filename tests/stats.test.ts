import { allFields, emptyFields, rankCoins, rankUps } from '../src/game/career/fieldStats';
import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { RIVALS } from '../src/game/ai/roster';
import { bookRecord } from '../src/game/career/career';
import { FEAT_COINS, emptied, finishRate, isDue, record, startRecorder, type Recorder } from '../src/game/career/stats';
import { addDart, addLeg, addVisit, emptySetStats, type SetStats } from '../src/game/darts/setStats';
import { createMatch, dartKey, reduce, skipToHuman, type FlowDeps, type FlowEffect, type MatchConfig, type MatchState } from '../src/game/flow/matchFlow';
import { CHALLENGE_FORMAT, CLOCK_FORMAT, CRICKET_FORMAT, FINISH_FORMAT, PRACTICE_FORMAT, bestKey, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { MISS_FIELD, aimPoint, fieldById } from '../src/game/rules/board';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import type { SettledThrow } from '../src/game/throw/settleLanding';

const DAY = '2026-12-24';
const LENA = humanSeat('Lena', 'owner');
const TOM = humanSeat('Tom', 'guest');
const setup = { day: DAY, goalId: 'triples', assist: 'normal' } as const;

const begin = (state: MatchState): Recorder => {
  const rec = startRecorder(state, setup);
  if (!rec) throw new Error('Kein Protokoll');
  return rec;
};

/** Spielt ein Match zu Ende. Menschen werfen wie ein Gegner aus der Liste. `restart` verliert das Protokoll wie ein Neustart der App, `skip` spult immer vor. */
const play = (cfg: MatchConfig, skill: string, start: SaveV2, { restart = false, skip = false } = {}) => {
  const deps: FlowDeps = { engine: engineFor(cfg.format.mode), planBotDart };
  let state = createMatch(cfg, deps);
  let rec = begin(state);
  let save = start;
  const effects: FlowEffect[] = [];
  while (state.phase !== 'result') {
    const seats = state.seats.map((seat) => (seat.kind === 'human' ? botSeat(seat.name, skill) : seat));
    const step =
      state.phase === 'aiming'
        ? reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled: planBotDart({ ...state, seats }, dartKey(state)) }, deps)
        : skip && state.phase !== 'handover'
          ? skipToHuman(state, deps)
          : reduce(state, state.phase === 'flight' ? { t: 'landed', throwId: state.throwId } : { t: 'continue' }, deps);
    state = step.state;
    effects.push(...step.effects);
    // Wie im Spiel: Der Ablauf liefert die Effekte einzeln.
    for (const effect of step.effects) {
      rec = record(rec, effect);
      if (!isDue(rec, effect)) continue;
      save = bookRecord(save, rec).save;
      rec = emptied(rec);
    }
    if (restart && state.phase !== 'result') rec = begin(JSON.parse(JSON.stringify(state)) as MatchState);
  }
  return { state, effects, save };
};

/** Statistik des Dart-Sets, nachgezählt aus den Effekten. */
const countSet = (effects: readonly FlowEffect[], seat: number, key: string | null): SetStats =>
  effects.reduce((set, e) => {
    if (e.t === 'dartScored' && e.seat === seat) return addDart(set, e.settled);
    if (e.t === 'visitClosed' && e.seat === seat) return addVisit(set, e.score);
    return e.t === 'unitWon' && e.seat === seat ? addLeg(set, e.darts, key) : set;
  }, emptySetStats());

const CONFIGS: [MatchConfig, string][] = Array.from({ length: 24 }, (_, i) => {
  const format = x01Format(([170, 301, 501] as const)[i % 3], i % 2 ? 'double' : 'single', 1 + (i % 3));
  const rival = RIVALS[i % RIVALS.length];
  const seats = i % 4 === 3 ? [LENA] : i % 4 === 2 ? [TOM, LENA] : [LENA, botSeat(rival.name, rival.id, 4)];
  return [matchConfig(format, seats, i + 1, (seats.length > 1 ? i % 2 : 0) as 0 | 1), RIVALS[(i * 5 + 3) % RIVALS.length].id];
});

describe('Protokoll eines Matches', () => {
  it('stimmt mit dem Ablauf überein', () => {
    for (const [cfg, skill] of CONFIGS) {
      const { state, effects, save } = play(cfg, skill, defaultSave());
      const seat = cfg.seats.indexOf(LENA);
      const duel = cfg.seats.length > 1;
      const { stats } = save;
      const { darts, points, busts, bounces } = state.stats[seat];
      expect(stats).toMatchObject({ darts, points, busts, bounces });
      const legs = effects.filter((e) => e.t === 'unitWon');
      const won = legs.filter((e) => e.seat === seat).length;
      expect([stats.legsWon, stats.legsLost]).toEqual(duel ? [won, legs.length - won] : [0, 0]);
      expect(stats.checkouts).toBe(won);
      const own = effects.flatMap((e) => (e.t === 'dartScored' && e.seat === seat ? [e] : []));
      expect(stats.checkoutDarts).toBe(own.filter((e) => e.couldFinish).length);
      expect(save.setStats).toEqual({ stammgast: countSet(effects, seat, bestKey(cfg.format)) });
      const visits = effects.flatMap((e) => (e.t === 'visitClosed' && e.seat === seat ? [e.score] : []));
      expect(stats.highestVisit).toBe(Math.max(...visits));
      expect(stats.count180).toBe(visits.filter((v) => v === 180).length);
      expect(stats.perMode).toEqual({ x01: { played: 1, won: duel && state.winner === seat ? 1 : 0 } });

      expect(save.tuningLog).toHaveLength(legs.length);
      const sum = (read: (leg: SaveV2['tuningLog'][number]) => number): number => save.tuningLog.reduce((total, leg) => total + read(leg), 0);
      expect([sum((l) => l.darts), sum((l) => l.points)]).toEqual([darts, points]);
      for (const leg of save.tuningLog) if (leg.won) expect(leg.points).toBe(cfg.format.start);
      const other = duel ? cfg.seats[1 - seat] : null;
      expect(save.tuningLog[0]).toMatchObject({
        day: DAY, assist: 'normal', mode: `x01:${cfg.format.start}:${cfg.format.out}`, opponent: other?.rivalId ?? null, offset: other?.strengthOffset ?? 0
      });
      expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    }
  });

  it('ein Neustart der App an jeder Stelle ändert nichts', () => {
    for (const [cfg, skill] of CONFIGS) {
      const normal = play(cfg, skill, defaultSave()).save;
      const restarted = play(cfg, skill, defaultSave(), { restart: true }).save;
      // Der offenen Aufnahme fehlen nach einem Absturz die Zielpunkte, deshalb kann eine Stufe des Scheibenmeisters später kommen.
      const coins = ({ wallet, fields }: SaveV2): number => wallet.coins - rankCoins(rankUps(emptyFields(), allFields(fields)));
      expect({ stats: restarted.stats, log: restarted.tuningLog, coins: coins(restarted) }).toEqual({ stats: normal.stats, log: normal.tuningLog, coins: coins(normal) });
    }
  });

  it('Vorspulen bucht dasselbe', () => {
    for (const [cfg, skill] of CONFIGS) {
      expect(play(cfg, skill, defaultSave(), { skip: true }).save).toEqual(play(cfg, skill, defaultSave()).save);
    }
  });

  it('bucht jedes Leg, bevor das nächste beginnt', () => {
    const cfg = matchConfig(x01Format(170, 'single', 2), [LENA, botSeat('Heinz', 'heinz')], 3);
    const deps: FlowDeps = { engine: engineFor('x01'), planBotDart };
    let state = createMatch(cfg, deps);
    let rec = begin(state);
    let save = defaultSave();
    while (state.phase !== 'unitEnd') {
      const seats = [botSeat('Lena', 'rex'), state.seats[1]];
      const step =
        state.phase === 'aiming'
          ? reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled: planBotDart({ ...state, seats }, dartKey(state)) }, deps)
          : reduce(state, state.phase === 'flight' ? { t: 'landed', throwId: state.throwId } : { t: 'continue' }, deps);
      state = step.state;
      for (const effect of step.effects) {
        rec = record(rec, effect);
        if (!isDue(rec, effect)) continue;
        save = bookRecord(save, rec).save;
        rec = emptied(rec);
      }
    }
    expect(save.stats.legsWon + save.stats.legsLost).toBe(1);
    expect(save.tuningLog).toHaveLength(1);
  });

  it('Rund um die Uhr, Cricket und Finish-Training zählen für das Dart-Set und den Modus, nicht für den Schnitt', () => {
    for (const format of [CLOCK_FORMAT, CRICKET_FORMAT]) {
      const start = defaultSave();
      start.owner.dart.barrelId = 'ruhe';
      const { state, effects, save } = play(matchConfig(format, [LENA, botSeat('Mia', 'mia')], 5), 'rex', start);
      expect(state.winner).toBe(0);
      expect(save.setStats).toEqual({ ankerwache: countSet(effects, 0, bestKey(format)) });
      expect(save.setStats?.ankerwache).toMatchObject({ legs: 1, darts: state.stats[0].darts });
      expect(save.stats).toEqual({ ...defaultSave().stats, perMode: { [format.mode]: { played: 1, won: 1 } } });
      expect(save.tuningLog).toEqual([]);
      expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    }
    const { tally } = throwAll(matchConfig(FINISH_FORMAT, [LENA], 1), Array.from({ length: 30 }, () => 'MISS'));
    expect(tally.stats).toEqual({ ...defaultSave().stats, perMode: { finish: { played: 1, won: 0 } } });
    expect(tally).toMatchObject({ coins: 0, set: { darts: 30, legs: 0 } });
  });

  it('sammelt über mehrere Matches und behält die letzten 50 Legs', () => {
    let save = defaultSave();
    let darts = 0;
    for (let i = 0; i < 4; i += 1) {
      for (const [cfg, skill] of CONFIGS.slice(0, 12)) {
        const match = play({ ...cfg, seed: cfg.seed + 100 * i }, skill, save);
        save = match.save;
        darts += match.state.stats[cfg.seats.indexOf(LENA)].darts;
      }
    }
    expect(save.stats.darts).toBe(darts);
    expect(save.stats.perMode.x01.played).toBe(48);
    expect(save.tuningLog).toHaveLength(50);
    expect(finishRate(save.stats)).toBeCloseTo(save.stats.checkouts / save.stats.checkoutDarts);
    expect(finishRate(defaultSave().stats)).toBeNull();
  });
});

const hit = (id: string): SettledThrow => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  const point = id === 'MISS' ? { x: 0, y: 200 } : aimPoint(id);
  return { aim: point, settled: { kind: 'stuck', field, score: field.score, point }, flightMs: 300, breakdown: null };
};

/** Wirft der Reihe nach diese Felder und protokolliert mit. */
const throwAll = (cfg: MatchConfig, ids: string[]): Recorder => {
  const deps: FlowDeps = { engine: engineFor(cfg.format.mode), planBotDart };
  let state = createMatch(cfg, deps);
  let rec = begin(state);
  const send = (ev: Parameters<typeof reduce>[1]): void => {
    const step = reduce(state, ev, deps);
    state = step.state;
    rec = step.effects.reduce(record, rec);
  };
  send({ t: 'start' });
  for (const id of ids) {
    send({ t: 'holdStart' });
    send({ t: 'release', settled: hit(id) });
    send({ t: 'landed', throwId: state.throwId });
    send({ t: 'continue' });
    if (state.phase === 'visitEnd') send({ t: 'continue' });
  }
  return rec;
};

describe('Besondere Würfe', () => {
  it('180 und hohes Finish bringen Münzen und zählen einmal', () => {
    const { tally } = throwAll(matchConfig(x01Format(301, 'double'), [LENA], 1), ['T20', 'T20', 'T20', 'T20', 'S11', 'D25']);
    expect(tally.stats).toMatchObject({ darts: 6, points: 301, count180: 1, highestVisit: 180, highestCheckout: 121, checkouts: 1, checkoutDarts: 1 });
    expect(tally.coins).toBe(FEAT_COINS.oneEighty + FEAT_COINS.highFinish);
    expect(tally.goalSteps).toBe(4);
    const booked = bookRecord(defaultSave(), throwAll(matchConfig(x01Format(170, 'double'), [LENA], 1), ['T20', 'T20', 'D25']));
    expect(booked).toMatchObject({ coins: FEAT_COINS.highFinish, achievements: ['hunderter', 'hohesFinish', 'meisterfinish'], save: { wallet: { coins: FEAT_COINS.highFinish } } });
  });

  it('überworfene Aufnahmen bringen Darts, aber keine Punkte', () => {
    const { tally, leg } = throwAll(matchConfig(x01Format(170, 'double'), [LENA], 1), ['T20', 'T20', 'S20', 'S10', 'T20', 'MISS']);
    expect(tally.stats).toMatchObject({ darts: 6, points: 140, busts: 1, highestVisit: 140 });
    expect(leg).toEqual({ darts: 6, points: 140 });
  });

  it('Training und Challenge verändern den Schnitt nicht, zählen aber fürs Tagesziel und die Darts', () => {
    const practice = throwAll(matchConfig(PRACTICE_FORMAT, [LENA], 1), ['T20', 'T20', 'T20', 'MISS']).tally;
    expect(practice).toMatchObject({ stats: defaultSave().stats, legs: [], coins: 0, goalSteps: 3 });
    expect(practice.set).toMatchObject({ darts: 4, points: 180, trebles: 3, count180: 1 });
    const challenge = throwAll(matchConfig(CHALLENGE_FORMAT, [LENA], 1), Array.from({ length: 9 }, () => 'MISS')).tally;
    expect(challenge.stats).toEqual({ ...defaultSave().stats, perMode: { challenge: { played: 1, won: 0 } } });
  });

  it('Würfe des Gastes ändern nichts', () => {
    const cfg = matchConfig(x01Format(301, 'double'), [TOM, LENA], 1);
    const rec = begin(createMatch(cfg, { engine: engineFor('x01'), planBotDart }));
    const settled = hit('T20');
    const effect: FlowEffect = {
      t: 'dartScored', seat: 0, throwId: 1, verdict: { kind: 'scored' }, settled, couldFinish: false,
      dart: { fieldId: 'T20', points: 60, isDouble: false, bounced: false }
    };
    expect(record(rec, effect)).toBe(rec);
    expect(startRecorder(createMatch(matchConfig(x01Format(301, 'double'), [TOM], 1), { engine: engineFor('x01'), planBotDart }), setup)).toBeNull();
  });
});
