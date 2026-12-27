import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameClock } from '../src/game/flow/GameClock';
import type { FlowDeps, FlowEffect, MatchState } from '../src/game/flow/matchFlow';
import { MatchRunner } from '../src/game/flow/matchRunner';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { aimPoint, fieldById } from '../src/game/rules/board';
import type { SettledThrow } from '../src/game/throw/settleLanding';

const hit = (id: string): SettledThrow => {
  const field = fieldById(id);
  return { aim: aimPoint(id), settled: { kind: 'stuck', field, score: field.score, point: aimPoint(id) }, flightMs: 300, breakdown: null };
};

const FORMAT = x01Format(170, 'double');
const ROUTE = ['T20', 'T20', 'D25'];
const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: (_state, key) => hit(ROUTE[key.dart]) };
const LENA = humanSeat('Lena', 'owner');
const BOT = botSeat('Bot', 'test');

const setup = (sink: (effect: FlowEffect, state: MatchState) => void = () => undefined) => {
  const clock = new GameClock();
  const effects: FlowEffect[] = [];
  const snapshots: (MatchState | null)[] = [];
  const runner = new MatchRunner(
    deps,
    clock,
    (effect, state) => {
      effects.push(effect);
      sink(effect, state);
    },
    (state) => snapshots.push(state)
  );
  let now = 0;
  clock.frame(now);
  const run = (ms: number): void => {
    for (const end = now + ms; now < end; ) clock.frame((now = Math.min(end, now + 50)));
  };
  return { clock, effects, snapshots, runner, run };
};

const phases = (effects: readonly FlowEffect[]): string[] => effects.flatMap((e) => (e.t === 'phase' ? [e.phase] : []));

afterEach(() => vi.restoreAllMocks());

describe('MatchRunner', () => {
  it('spielt ein Match allein mit der Spieluhr zu Ende', () => {
    const { runner, run, effects } = setup();
    runner.start(matchConfig(FORMAT, [BOT, BOT], 1));
    run(40000);
    expect(runner.state).toMatchObject({ phase: 'result', winner: 0, throwId: 3 });
    expect(phases(effects)[0]).toBe('intro');
    expect(effects.filter((e) => e.t === 'matchWon')).toHaveLength(1);
  });

  it('sichert beim Verlassen den Stand von jetzt, nach dem Ende nicht mehr', () => {
    const { runner, run, snapshots } = setup();
    runner.start(matchConfig(FORMAT, [LENA, BOT], 1));
    runner.send({ t: 'start' });
    run(1500);
    runner.send({ t: 'holdStart' });
    const { state } = runner;
    expect(state).toMatchObject({ phase: 'aiming', holding: true });
    runner.dispose();
    expect(snapshots[snapshots.length - 1]).toMatchObject({ phase: 'aiming', holding: false, phaseMs: state?.phaseMs });
    const over = setup();
    over.runner.start(matchConfig(FORMAT, [BOT, BOT], 1));
    over.run(40000);
    over.runner.dispose();
    expect(over.snapshots[over.snapshots.length - 1]).toBeNull();
  });

  it('räumt das gesicherte Match erst weg, wenn alles gebucht ist', () => {
    let atBooking: number | null = null;
    const made = setup((effect) => {
      if (effect.t === 'phase' && effect.phase === 'result') atBooking = made.snapshots.filter((state) => state === null).length;
    });
    made.runner.start(matchConfig(FORMAT, [BOT, BOT], 1));
    made.run(40000);
    expect(atBooking).toBe(0);
    expect(made.snapshots[made.snapshots.length - 1]).toBeNull();
  });

  it('läuft weiter und meldet den Fehler, wenn Darstellung oder Speichern scheitern', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const clock = new GameClock();
    const broken = () => {
      throw new Error('kaputt');
    };
    const runner = new MatchRunner(deps, clock, broken, broken);
    runner.start(matchConfig(FORMAT, [BOT], 1));
    for (let now = 0; now < 40000; now += 50) clock.frame(now);
    expect(runner.state?.phase).toBe('result');
    expect(error).toHaveBeenCalled();
  });

  it('verarbeitet Ereignisse aus dem Empfänger erst nach allen Effekten', () => {
    const order: string[] = [];
    const t = setup((effect, state) => {
      order.push(effect.t === 'phase' ? effect.phase : effect.t);
      if (effect.t === 'dartScored') {
        t.runner.send({ t: 'continue' });
        expect(state.phase).toBe('landed');
      }
    });
    t.runner.start(matchConfig(FORMAT, [LENA], 1));
    t.runner.send({ t: 'start' });
    t.runner.send({ t: 'holdStart' });
    t.runner.send({ t: 'release', settled: hit('T20') });
    t.runner.send({ t: 'landed', throwId: 1 });
    expect(order).toEqual(['clearDarts', 'intro', 'aiming', 'fly', 'flight', 'dartScored', 'landed', 'aiming']);
  });

  it('hält mit der Pause auch die Uhr an und gibt nur den eigenen Grund frei', () => {
    const { runner, clock, run, snapshots } = setup();
    runner.start(matchConfig(FORMAT, [BOT], 1));
    runner.send({ t: 'pause' });
    expect(clock.paused).toBe(true);
    expect(snapshots[snapshots.length - 1]).toMatchObject({ phase: 'intro', paused: true });
    const before = clock.nowMs;
    run(20000);
    expect(clock.nowMs).toBe(before);
    expect(runner.state?.phase).toBe('intro');
    clock.pause('tab');
    runner.send({ t: 'resume' });
    expect(clock.paused).toBe(true);
    clock.resume('tab');
    expect(clock.paused).toBe(false);
  });

  it('gibt den Stand an Aufnahmegrenzen heraus und spielt ihn gleich weiter', () => {
    const first = setup();
    first.runner.start(matchConfig(FORMAT, [LENA, BOT], 1));
    first.runner.send({ t: 'start' });
    for (let dart = 1; dart <= 3; dart += 1) {
      first.runner.send({ t: 'holdStart' });
      first.runner.send({ t: 'release', settled: hit('S1') });
      first.runner.send({ t: 'landed', throwId: dart });
      first.runner.send({ t: 'continue' });
    }
    expect(first.snapshots.map((s) => s?.phase)).toEqual(['intro', 'landed', 'landed', 'landed', 'visitEnd']);
    const saved = JSON.parse(JSON.stringify(first.snapshots[4])) as MatchState;

    const second = setup();
    second.runner.restore(saved);
    expect(phases(second.effects)).toEqual(['visitEnd']);
    for (const { runner } of [first, second]) {
      runner.skip();
      expect(runner.state).toMatchObject({ phase: 'result', winner: 1 });
    }
    expect(second.runner.state).toEqual(first.runner.state);
    expect(first.snapshots[first.snapshots.length - 1]).toBeNull();
  });

  it('verliert keinen Dart, wenn das Spiel mitten in der Aufnahme schließt', () => {
    const first = setup();
    first.runner.start(matchConfig(x01Format(501, 'double'), [LENA, BOT], 1));
    first.runner.send({ t: 'start' });
    first.runner.send({ t: 'holdStart' });
    first.runner.send({ t: 'release', settled: hit('T20') });
    first.runner.send({ t: 'landed', throwId: 1 });
    const second = setup();
    second.runner.restore(JSON.parse(JSON.stringify(first.snapshots[first.snapshots.length - 1])) as MatchState);
    second.runner.send({ t: 'continue' });
    expect(second.runner.state).toMatchObject({ phase: 'aiming', dartInVisit: 1 });
    expect(second.runner.state?.visitDarts).toHaveLength(1);
  });

  it('sichert den Stand auch, wenn Vorspulen das Ende einer Aufnahme überspringt', () => {
    const t = setup();
    t.runner.start(matchConfig(x01Format(501, 'double'), [LENA, BOT], 1));
    t.runner.send({ t: 'start' });
    for (let dart = 1; dart <= 3; dart += 1) {
      t.runner.send({ t: 'holdStart' });
      t.runner.send({ t: 'release', settled: hit('T20') });
      t.runner.send({ t: 'landed', throwId: dart });
      if (dart < 3) t.runner.send({ t: 'continue' });
    }
    expect(t.snapshots).toHaveLength(4);
    t.runner.skip();
    expect(t.effects.filter((e) => e.t === 'visitClosed')).toHaveLength(2);
    expect(t.snapshots).toHaveLength(5);
    expect(t.snapshots[4]).toBe(t.runner.state);
    expect(t.snapshots[4]).toMatchObject({ phase: 'aiming', seat: 0, visitNo: 2, mode: { rests: [321, 331] } });
  });

  it('räumt die Scheibe vor jedem neuen und jedem geladenen Match', () => {
    const t = setup();
    t.runner.start(matchConfig(FORMAT, [BOT], 1));
    t.runner.skip();
    expect(t.runner.state).toMatchObject({ phase: 'result' });
    expect(t.runner.state?.stuck).toHaveLength(3);
    for (const begin of [() => t.runner.start(matchConfig(FORMAT, [LENA], 2)), () => t.runner.restore(JSON.parse(JSON.stringify(t.runner.state)) as MatchState)]) {
      t.effects.length = 0;
      begin();
      expect(t.effects).toEqual([{ t: 'clearDarts' }, { t: 'phase', phase: 'intro' }]);
    }
  });

  it('ist nach dem Beenden still, auch wenn der Empfänger selbst beendet', () => {
    const t = setup((effect) => {
      if (effect.t === 'fly') t.runner.dispose();
    });
    t.runner.start(matchConfig(FORMAT, [BOT], 1));
    t.runner.send({ t: 'start' });
    t.runner.send({ t: 'continue' });
    expect(t.effects[t.effects.length - 1].t).toBe('fly');
    t.run(20000);
    t.runner.send({ t: 'continue' });
    t.runner.start(matchConfig(FORMAT, [BOT], 1));
    expect(t.runner.state).toBeNull();
    expect(t.effects[t.effects.length - 1].t).toBe('fly');
  });
});
