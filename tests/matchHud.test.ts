import { describe, expect, it } from 'vitest';
import { bookRecord } from '../src/game/career/career';
import { record, startRecorder, withDarts } from '../src/game/career/stats';
import { finishMarks } from '../src/game/flow/finishMarks';
import { createMatch, mayChangeDarts, reduce, type FlowDeps, type FlowEffect, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { CRICKET_FORMAT, PRACTICE_FORMAT, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { gearWith, plainGear } from '../src/game/rpg/gear';
import { aimPoint, fieldById, type FieldId } from '../src/game/rules/board';
import { bestRoute, openings } from '../src/game/rules/checkout';
import { defaultSave, parseSave } from '../src/game/save/schema';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { arcadeInfo } from '../src/ui/hud/arcadeViews';
import { hudModel } from '../src/ui/hud/matchView';
import { modeRound } from '../src/ui/hud/modeView';

const hit = (id: FieldId): SettledThrow => ({ aim: aimPoint(id), settled: { kind: 'stuck', point: aimPoint(id), field: fieldById(id), score: fieldById(id).score } as SettledThrow['settled'], flightMs: 200, breakdown: null });

const lena = { ...humanSeat('Lena', 'owner'), gear: plainGear('stammgast') };
const table = (format: MatchFormat, seats = [lena, botSeat('Kalle', 'kalle')]) => {
  const deps: FlowDeps = { engine: engineFor(format.mode), planBotDart: () => hit('S1') };
  const game = {
    state: createMatch(matchConfig(format, seats, 7), deps) as MatchState,
    effects: [] as FlowEffect[],
    send(event: FlowEvent) {
      const step = reduce(game.state, event, deps);
      game.state = step.state;
      game.effects.push(...step.effects);
    },
    throwAt(...ids: FieldId[]) {
      for (const id of ids) {
        game.send({ t: 'holdStart' });
        game.send({ t: 'release', settled: hit(id) });
        game.send({ t: 'landed', throwId: game.state.throwId });
        game.send({ t: 'continue' });
      }
    }
  };
  game.send({ t: 'start' });
  return game;
};
const solo = [lena];

describe('Checkout auf der Scheibe', () => {
  it('nennt nur Felder, mit denen es wirklich genauso schnell geht', () => {
    for (const out of ['double', 'single', 'master'] as const)
      for (let rest = 2; rest <= 170; rest++) {
        const best = bestRoute(rest, 3, out);
        const ways = openings(rest, 3, out);
        expect(ways.length > 0).toBe(best !== null);
        for (const id of ways) {
          const left = rest - fieldById(id).score;
          if (best!.darts.length === 1) expect(left).toBe(0);
          else expect(bestRoute(left, best!.darts.length - 1, out)?.darts.length).toBe(best!.darts.length - 1);
        }
      }
  });

  it('zeigt diesen Dart, den Rest des Wegs und Alternativen, je nach Einstellung', () => {
    const game = table({ ...x01Format(301, 'double') }, solo);
    expect(finishMarks(game.state, 'all')).toBeNull();
    game.throwAt('T20', 'T20', 'S11');
    game.send({ t: 'continue' });
    const marks = finishMarks(game.state, 'all');
    expect(marks?.now).toBe('T20');
    expect(marks!.later.length).toBeGreaterThan(0);
    expect(marks!.also.length).toBeLessThanOrEqual(3);
    expect([...marks!.later, ...marks!.also]).not.toContain(marks!.now);
    expect(finishMarks(game.state, 'next')).toEqual({ now: 'T20', later: [], also: [] });
    expect(finishMarks(game.state, 'off')).toBeNull();
  });

  it('leuchtet nicht in Modi ohne Checkout', () => {
    expect(finishMarks(table(CRICKET_FORMAT).state, 'all')).toBeNull();
  });

  it('merkt sich die Einstellung, alles andere fällt auf „alles“ zurück', () => {
    const read = (finish: unknown) => parseSave({ ...defaultSave(), settings: { ...defaultSave().settings, finish } })?.settings.finish;
    expect([read('next'), read('off'), read('all'), read('quatsch')]).toEqual(['next', 'off', undefined, undefined]);
  });
});

describe('Leiste mit den drei Darts', () => {
  it('kennt Art, Farbe und Punkte jedes Treffers', () => {
    const game = table(x01Format(501, 'double'), solo);
    game.throwAt('T20', 'D1');
    const { darts, plaque } = hudModel(game.state);
    expect(darts.slice(0, 2).map(({ kind, dark, points }) => [kind, dark, points])).toEqual([['triple', true, '60'], ['double', false, '2']]);
    expect([plaque?.name, plaque?.out]).toEqual(['501', 'double']);
  });
});

describe('Pfeile wechseln', () => {
  it('geht vor und nach der eigenen Aufnahme, nie mittendrin', () => {
    const game = table(x01Format(501, 'double'));
    const other = plainGear('ankerwache');
    expect(mayChangeDarts(game.state, 0)).toBe(true);
    expect(mayChangeDarts(game.state, 1)).toBe(false);
    game.throwAt('S20');
    expect(mayChangeDarts(game.state, 0)).toBe(false);
    game.send({ t: 'gear', seat: 0, gear: other });
    expect(game.state.seats[0].gear?.set).toBe('stammgast');
    game.throwAt('S20', 'S20');
    game.send({ t: 'continue' });
    expect(game.state.seat).toBe(1);
    game.send({ t: 'gear', seat: 0, gear: other });
    expect(game.state.seats[0].gear?.set).toBe('ankerwache');
  });

  it('zählt ab dann für das neue Set, das gemischte Leg ist keine Bestmarke', () => {
    const run = (swap: boolean) => {
      const game = table(x01Format(301, 'double'), solo);
      let rec = startRecorder(game.state, { day: '2026-12-27', goalId: 'triples', assist: 'normal' })!;
      const book = () => {
        for (const effect of game.effects.splice(0)) rec = record(rec, effect);
      };
      game.throwAt('T20', 'T20', 'T20');
      game.send({ t: 'continue' });
      book();
      if (swap) {
        game.send({ t: 'gear', seat: 0, gear: plainGear('ankerwache') });
        rec = withDarts(rec, game.state);
      }
      game.throwAt('T20', 'T15', 'D8');
      game.send({ t: 'continue' });
      book();
      return { rec, save: bookRecord(defaultSave(), rec).save };
    };
    const [same, mixed] = [run(false), run(true)];
    expect(same.rec.setId).toBe('stammgast');
    expect(mixed.rec.setId).toBe('ankerwache');
    const bests = (id: string, { save }: typeof same) => Object.keys(save.setStats?.[id]?.bestLegs ?? {});
    expect(bests('stammgast', same)).toEqual(['x01:301:double']);
    expect(bests('ankerwache', mixed)).toEqual([]);
    expect(mixed.rec.mixed).toBeUndefined();
  });

  it('nimmt im fairen Match und als Gast die Werte ohne Ausbau', () => {
    const save = defaultSave();
    expect(gearWith(save, 'guest', 'ankerwache', false)).toEqual(plainGear('ankerwache'));
    expect(gearWith(save, 'owner', 'ankerwache', true)).toEqual(plainGear('ankerwache'));
    expect(gearWith(save, 'owner', 'ankerwache', false).set).toBe('ankerwache');
    expect(save.owner.dart.barrelId).toBe(defaultSave().owner.dart.barrelId);
  });
});

describe('Übungen ohne Ende', () => {
  it('kennen keinen Zustand und lassen sich trotzdem anzeigen', () => {
    for (const board of ['steel', 'soft'] as const) {
      const game = table({ ...PRACTICE_FORMAT, board }, solo);
      expect(game.state.mode).toBeNull();
      expect(modeRound(game.state)).toBeNull();
      expect(arcadeInfo(game.state)).toBeNull();
      expect(() => hudModel(game.state)).not.toThrow();
      game.throwAt('T20', 'S5', 'S1');
      expect(() => hudModel(game.state)).not.toThrow();
      expect(modeRound(game.state)).toBeNull();
    }
  });
});
