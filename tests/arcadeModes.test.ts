import { describe, expect, it } from 'vitest';
import { botBanks, planBotDart } from '../src/game/ai/botPlanner';
import { RIVALS } from '../src/game/ai/roster';
import { createMatch, reduce, type FlowDeps } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, humanSeat, matchConfig } from '../src/game/flow/matchSetup';
import type { ApplyResult, ArcadeModeId, ModeEngine } from '../src/game/flow/modeEngine';
import { ARCADE_ENGINES } from '../src/game/flow/modes/arcadeModes';
import { bombMode } from '../src/game/flow/modes/bombMode';
import { cutthroatMode } from '../src/game/flow/modes/cricketMode';
import { highScoreMode } from '../src/game/flow/modes/highScoreMode';
import { jackpotMode } from '../src/game/flow/modes/jackpotMode';
import { killerMode } from '../src/game/flow/modes/killerMode';
import { LADDERS, LADDER_GOAL, SLIDES, ladderMode, landing } from '../src/game/flow/modes/ladderMode';
import { luckyMode, type LuckyRule } from '../src/game/flow/modes/luckyMode';
import { memoryMode, memoryPlace } from '../src/game/flow/modes/memoryMode';
import { runnerMode, runnerNumber } from '../src/game/flow/modes/runnerMode';
import { shanghaiMode } from '../src/game/flow/modes/shanghaiMode';
import { SPLIT_TARGETS, splitMode } from '../src/game/flow/modes/splitMode';
import { territoryMode } from '../src/game/flow/modes/territoryMode';
import { TICTAC_CELLS, ticTacMode } from '../src/game/flow/modes/ticTacMode';
import { MISS_FIELD, SEGMENTS, fieldById } from '../src/game/rules/board';
import { LAMP_COUNT } from '../src/game/rules/lamps';
import { toScoredDart, type ScoredDart } from '../src/game/rules/x01';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { thrown } from './thrown';

const dart = (id: string): ScoredDart => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  return toScoredDart({ kind: 'stuck', field, score: field.score, point: { x: 0, y: 0 } });
};
const IDS = Object.keys(ARCADE_ENGINES) as ArcadeModeId[];
const start = <S>(engine: ModeEngine<S>, seats = 2, seed = 5): S => engine.init(arcadeModeFormat(engine.id as ArcadeModeId), seats, seed);
/** Eine Aufnahme, endet wie im Spiel vorzeitig. */
const visit = <S>(engine: ModeEngine<S>, state: S, seat: number, ids: readonly string[]): ApplyResult<S> => {
  let result: ApplyResult<S> = { state: engine.beginVisit(state, seat), verdict: { kind: 'miss' }, visitOver: false, unitWonBy: null, sessionOver: false };
  for (const id of ids) {
    result = engine.applyDart(result.state, seat, dart(id), thrown(id));
    if (result.visitOver || result.sessionOver) break;
  }
  return result;
};
const MISSES = ['MISS', 'MISS', 'MISS'];
const depsOf = (mode: ArcadeModeId): FlowDeps => ({ engine: engineFor(mode), planBotDart, botBanks });
const bots = (n: number, from = 0) => Array.from({ length: n }, (_, i) => RIVALS[(from + i) % RIVALS.length]).map(({ id, name }) => botSeat(name, id));

describe('Automatenspiele allgemein', () => {
  it.each(IDS)('%s: Stand übersteht das Speichern, Lampen gibt es wirklich', (mode) => {
    const engine = engineFor(mode);
    const deps = depsOf(mode);
    const seats = [humanSeat('Du', 'owner'), humanSeat('Tom', 'guest')];
    let state = createMatch(matchConfig(arcadeModeFormat(mode), seats, 11), deps);
    for (let i = 0; i < 80 && state.phase !== 'result'; i += 1) {
      expect(parseMatch(JSON.parse(JSON.stringify(state)))).toEqual(state);
      const lights = engine.lights?.(state.mode, state.seat);
      for (const lamp of [...(lights?.targets ?? []), ...(lights?.painted.keys() ?? [])]) {
        expect(Number.isInteger(lamp) && lamp >= 0 && lamp < LAMP_COUNT, `${mode} ${lamp}`).toBe(true);
      }
      if (state.phase === 'aiming') {
        const field = fieldById(['S20', 'T7', 'D3', 'S25', 'D11', 'S5'][i % 6]);
        const settled = { aim: { x: 0, y: 0 }, settled: { kind: 'stuck' as const, field, score: field.score, point: { x: i, y: 0 } }, flightMs: 200, breakdown: null };
        state = reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled }, deps).state;
        state = reduce(state, { t: 'landed', throwId: state.throwId }, deps).state;
      } else state = reduce(state, { t: state.phase === 'intro' ? 'start' : 'continue' }, deps).state;
    }
    expect(state.throwId).toBeGreaterThan(3);
  });
});

describe('Klassiker', () => {
  it('Cut-Throat: Überzählige Treffer schreiben nur denen an, die noch offen sind', () => {
    let { state } = visit(cutthroatMode, start(cutthroatMode, 3), 0, ['T20', 'S20', 'D20']);
    expect(state.points).toEqual([0, 60, 60]);
    ({ state } = visit(cutthroatMode, state, 1, ['T20', 'S20', 'MISS']));
    expect(state.points).toEqual([0, 60, 80]);
    expect(cutthroatMode.leader?.(state)).toBe(0);
    const done = { marks: [[3, 3, 3, 3, 3, 3, 2], [0, 0, 0, 0, 0, 0, 0]], points: [30, 10] };
    expect(cutthroatMode.applyDart(done, 0, dart('S25'), thrown('S25')).unitWonBy).toBeNull();
    expect(cutthroatMode.applyDart({ ...done, points: [10, 10] }, 0, dart('S25'), thrown('S25')).unitWonBy).toBe(0);
  });

  it('Shanghai: Es zählt nur die Zahl der Runde, alle drei Ringe gewinnen sofort', () => {
    const one = visit(shanghaiMode, start(shanghaiMode), 0, ['S1', 'T1', 'T20']);
    expect(one.state.points).toEqual([4, 0]);
    const two = visit(shanghaiMode, visit(shanghaiMode, one.state, 1, MISSES).state, 0, ['T2', 'S2', 'D2']);
    expect(two).toMatchObject({ unitWonBy: 0, sessionOver: true, visitOver: true });
  });

  it('Splitscore: Drei Fehlwürfe halbieren, ein Treffer rettet', () => {
    const one = visit(splitMode, start(splitMode), 0, MISSES);
    expect(one.state.points).toEqual([20, 40]);
    const other = visit(splitMode, one.state, 1, ['MISS', 'D15', 'MISS']);
    expect(other.state.points).toEqual([20, 70]);
    const third = visit(splitMode, visit(splitMode, visit(splitMode, other.state, 0, ['S16']).state, 1, MISSES).state, 0, ['D3', 'S3', 'S3']);
    expect(SPLIT_TARGETS[2]).toBe('double');
    expect(third.state.points).toEqual([42, 35]);
  });

  it('Killer: erst scharf machen, dann Leben nehmen, Ausgeschiedene sind raus', () => {
    let state = start(killerMode, 3);
    const [a, b, c] = state.own;
    expect(new Set(state.own).size).toBe(3);
    ({ state } = visit(killerMode, state, 0, [`T${b}`, `D${a}`, `S${a}`]));
    expect(state).toMatchObject({ marks: [3, 1, 1], lives: [5, 5, 5] });
    ({ state } = visit(killerMode, state, 0, [`T${b}`, `D${b}`, `S${c}`]));
    expect(state.lives).toEqual([5, 0, 4]);
    expect([0, 1, 2].map((seat) => killerMode.isOut?.(state, seat))).toEqual([false, true, false]);
    expect(visit(killerMode, state, 0, [`T${c}`, `S${c}`])).toMatchObject({ unitWonBy: 0, sessionOver: true });
  });

  it('High Score: Nur die drei besten Aufnahmen zählen', () => {
    let state = start(highScoreMode, 1);
    for (const ids of [['S20'], ['T20'], ['S5'], ['D20']]) ({ state } = visit(highScoreMode, state, 0, [...ids, 'MISS', 'MISS']));
    expect(state.points).toEqual([120]);
  });
});

describe('Spiele mit Licht', () => {
  it('Lauflicht: Das Licht wandert mit der Zeit, Nachbarn zählen ein wenig', () => {
    const state = runnerMode.beginVisit(start(runnerMode), 0);
    const later = runnerMode.tick?.(state, 1400) ?? state;
    expect(SEGMENTS.indexOf(runnerNumber(later))).toBe((state.at + 1) % 20);
    expect(runnerMode.applyDart(later, 0, dart(`T${runnerNumber(later)}`), thrown()).state.points[0]).toBe(60);
    expect(runnerMode.applyDart(later, 0, dart(`S${runnerNumber(state)}`), thrown()).state.points[0]).toBe(5);
    expect(runnerMode.applyDart(later, 0, dart('D25'), thrown('D25')).state.points[0]).toBe(0);
  });

  it('im Match läuft das Licht nur, solange ein Mensch zielt oder sein Dart fliegt', () => {
    const deps = depsOf('runner');
    let state = createMatch(matchConfig(arcadeModeFormat('runner'), [humanSeat('Du', 'owner'), ...bots(1)], 3), deps);
    state = reduce(state, { t: 'tick', dtMs: 3000 }, deps).state;
    state = reduce(state, { t: 'start' }, deps).state;
    const before = state.mode;
    expect(state.phase).toBe('aiming');
    state = reduce(state, { t: 'tick', dtMs: 5000 }, deps).state;
    expect(state.mode).not.toEqual(before);
    const aimed = state.mode;
    expect(reduce(reduce(state, { t: 'pause' }, deps).state, { t: 'tick', dtMs: 5000 }, deps).state.mode).toEqual(aimed);
  });

  it('Merk dir das: Die Folge wird länger, gefragt ist die Stelle', () => {
    let state = memoryMode.beginVisit(start(memoryMode), 0);
    expect(state.order).toHaveLength(3);
    expect(memoryMode.lights?.(state, 0).targets.length).toBeGreaterThan(0);
    state = memoryMode.tick?.(state, 1000 * 3) ?? state;
    expect(memoryMode.lights?.(state, 0).targets).toEqual([]);
    const wanted = state.order[memoryPlace(state) - 1];
    expect(memoryMode.applyDart(state, 0, dart(`D${wanted}`), thrown(`D${wanted}`)).state.points[0]).toBe(40);
    expect(memoryMode.beginVisit(state, 1).order).not.toEqual(state.order);
    expect(memoryMode.beginVisit(state, 0).order).toHaveLength(4);
  });

  it('Gebietskampf: Mauern halten, bis sie fallen', () => {
    let { state } = visit(territoryMode, start(territoryMode), 0, ['D20', 'S25', 'MISS']);
    // Wer beginnt, besitzt schon die 20 und die 3, das Bull nimmt das nächste freie Land.
    expect(state.points).toEqual([3, 0]);
    expect([state.owner[0], state.owner[1], state.wall[0]]).toEqual([0, 0, 3]);
    ({ state } = visit(territoryMode, state, 1, ['T20', 'S20', 'MISS']));
    expect(state.points).toEqual([2, 1]);
    ({ state } = visit(territoryMode, state, 0, ['T20', 'MISS', 'MISS']));
    expect(state).toMatchObject({ points: [3, 0] });
    expect(state.wall[0]).toBe(2);
  });

  it('Drei gewinnt: Die neun Felder decken die ganze Scheibe ab, eine Reihe gewinnt', () => {
    expect(TICTAC_CELLS.flat().sort((a, b) => a - b)).toEqual([...SEGMENTS, 25].sort((a, b) => a - b));
    const row = visit(ticTacMode, start(ticTacMode), 1, ['T12', 'T20', 'T4']);
    expect(row).toMatchObject({ unitWonBy: 1, sessionOver: true });
    const taken = visit(ticTacMode, visit(ticTacMode, start(ticTacMode), 1, ['T12', 'MISS', 'MISS']).state, 0, ['T9', 'S20', 'D5']);
    expect(taken.state.points).toEqual([1, 1]);
  });
});

describe('Partyspiele', () => {
  it('Bombe: Der richtige Draht bringt Zeit, der falsche kostet welche', () => {
    const state = start(bombMode);
    const [first, second] = state.wires;
    expect(bombMode.applyDart(state, 0, dart(`S${second[0]}`), thrown(`S${second[0]}`)).state).toMatchObject({ limitMs: 55_000, cut: 0 });
    expect(bombMode.applyDart(state, 0, dart('D25'), thrown('D25')).state).toMatchObject({ limitMs: 60_000, cut: 0 });
    let now = state;
    for (const wire of state.wires) now = bombMode.applyDart(now, 0, dart(`S${wire[0]}`), thrown(`S${wire[0]}`)).state;
    expect(now).toMatchObject({ defused: 1, cut: 0, total: 3 });
    expect(now.wires).toHaveLength(4);
    expect(bombMode.applyDart(state, 0, dart(`T${first[1]}`), thrown(`T${first[1]}`)).state.cut).toBe(1);
    for (let bomb = 0; bomb < 60; bomb += 1) {
      const { wires } = bombMode.init(arcadeModeFormat('bomb'), 1, bomb);
      expect(new Set(wires.flat()).size).toBe(wires.flat().length);
    }
    expect(bombMode.onTimeout?.(now)).toMatchObject({ sessionOver: true, unitWonBy: null });
  });

  it('Bombe: Wer im Schnitt drei Sekunden zielt und immer trifft, fliegt trotzdem irgendwann auf', () => {
    let state = start(bombMode);
    let used = 0;
    while (used < state.limitMs && state.total < 500) {
      used += 3_000;
      // Schmale Drähte trifft auch ein guter Spieler nur jedes zweite Mal.
      if (state.wires[0].length === 1 && (used / 3_000) % 2 === 0) continue;
      state = bombMode.applyDart(state, 0, dart(`S${state.wires[state.cut][0]}`), thrown(`S${state.wires[state.cut][0]}`)).state;
    }
    expect(state.total).toBeGreaterThan(30);
    expect(state.total).toBeLessThan(90);
  });

  it('Jackpot: sichern behält, Rot verliert, Bull räumt ab', () => {
    const state = jackpotMode.beginVisit(start(jackpotMode), 0);
    expect(jackpotMode.bank?.(state, 0)).toBeNull();
    const safe = state.order[19];
    const red = state.order[0];
    const one = jackpotMode.applyDart(state, 0, dart(`S${safe}`), thrown(`S${safe}`)).state;
    expect(one.pot).toBe(safe);
    expect(jackpotMode.bank?.(one, 0)).toMatchObject({ visitOver: true, state: { points: [safe, 0], pot: 0 } });
    const lost = jackpotMode.applyDart(one, 0, dart(`S${red}`), thrown(`S${red}`));
    expect(lost).toMatchObject({ visitOver: true, verdict: { kind: 'miss' }, state: { points: [0, 0], jackpot: 50 + safe } });
    expect(jackpotMode.applyDart(one, 0, dart('D25'), thrown('D25')).state).toMatchObject({ pot: safe + 100 + 50, jackpot: 50 });
    const all = visit(jackpotMode, start(jackpotMode), 0, [`S${safe}`, `S${safe}`, `S${safe}`]);
    expect(all.state.points[0]).toBe(6 * safe);
  });

  it('im Match beendet „Sichern“ die Aufnahme, aber nur beim Zielen und nur mit etwas im Topf', () => {
    const deps = depsOf('jackpot');
    let state = createMatch(matchConfig(arcadeModeFormat('jackpot'), [humanSeat('Du', 'owner'), ...bots(1)], 3), deps);
    expect(reduce(state, { t: 'bank' }, deps).state).toBe(state);
    state = reduce(state, { t: 'start' }, deps).state;
    expect(reduce(state, { t: 'bank' }, deps).state).toBe(state);
    const field = fieldById(`S${(state.mode as ReturnType<typeof jackpotMode.init>).order[19]}`);
    const settled = { aim: { x: 0, y: 0 }, settled: { kind: 'stuck' as const, field, score: field.score, point: { x: 0, y: 0 } }, flightMs: 200, breakdown: null };
    state = reduce(reduce(state, { t: 'holdStart' }, deps).state, { t: 'release', settled }, deps).state;
    state = reduce(state, { t: 'landed', throwId: state.throwId }, deps).state;
    state = reduce(state, { t: 'continue' }, deps).state;
    const step = reduce(state, { t: 'bank' }, deps);
    expect(step.state.phase).toBe('visitEnd');
    expect(step.effects.map(({ t }) => t)).toEqual(['banked', 'visitClosed', 'phase']);
    expect(reduce(step.state, { t: 'continue' }, deps).state.seat).toBe(1);
  });

  it('Glücksfeld: Jede Regel rechnet richtig', () => {
    const points = (rule: LuckyRule, ids: string[]): number => visit(luckyMode, { ...start(luckyMode), rules: Array.from({ length: 8 }, () => rule) }, 0, ids).state.points[0];
    expect(points('doubles', ['D5', 'S5', 'D25'])).toBe(40 + 5 + 200);
    expect(points('even', ['S20', 'S19', 'S25'])).toBe(40);
    expect(points('odd', ['T19', 'S20', 'S25'])).toBe(114 + 50);
    expect(points('small', ['S10', 'S11', 'S25'])).toBe(50);
    expect(points('flip', ['T1', 'S20', 'D25'])).toBe(60 + 1 + 50);
    expect(points('bull', ['D25', 'S3', 'MISS'])).toBe(203);
    expect(points('noRings', ['T20', 'D20', 'S20'])).toBe(40);
    expect(points('left', ['S11', 'S6', 'S25'])).toBe(47);
    expect(points('last', ['S20', 'S20', 'S20'])).toBe(100);
    expect(points('twins', ['S20', 'S20', 'T20'])).toBe(20 + 60 + 180);
  });

  it('gleicht den Anwurf aus, aber nur vor der ersten Aufnahme', () => {
    const second = <S>(mode: ModeEngine<S>): S => mode.beginVisit(mode.beginVisit(start(mode, 3), 1), 2);
    expect(second(killerMode).marks).toEqual([1, 0, 1]);
    expect(second(ladderMode).at).toEqual([4, 0, 4]);
    expect(second(ticTacMode).marks[4]).toEqual([1, 0, 1]);
    expect(second(territoryMode).points).toEqual([0, 2, 0]);
    for (const mode of [killerMode, ladderMode, ticTacMode, territoryMode] as ModeEngine<any>[]) expect(JSON.stringify(mode.beginVisit(start(mode, 1), 0))).not.toMatch(/"(marks|at)":\[+[14]/);
  });

  it('Leiter und Rutsche: Kein Ziel ist selbst wieder eine Leiter oder Rutsche, 40 gewinnt', () => {
    for (const to of [...Object.values(LADDERS), ...Object.values(SLIDES)]) {
      expect(LADDERS[to] ?? SLIDES[to]).toBeUndefined();
    }
    expect(landing(4, 1)).toBe(13);
    expect(landing(38, 5)).toBe(LADDER_GOAL);
    const state = { ...start(ladderMode), at: [37, 3] };
    expect(ladderMode.applyDart(ladderMode.beginVisit(state, 0), 0, dart('S7'), thrown('S7')).state.at).toEqual([28, 4]);
    expect(ladderMode.applyDart(ladderMode.beginVisit(state, 0), 0, dart('T7'), thrown('T7'))).toMatchObject({ unitWonBy: 0, sessionOver: true });
  });
});
