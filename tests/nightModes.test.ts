import { describe, expect, it } from 'vitest';
import { LEAGUE_FINAL } from '../src/game/career/league';
import { isNightOpen, isNightReady } from '../src/game/career/night';
import { parseArcade } from '../src/game/arcade/purse';
import { arcadeModeFormat } from '../src/game/flow/matchSetup';
import type { ApplyResult, ModeEngine, NightModeId } from '../src/game/flow/modeEngine';
import { ARCADE_MODE_IDS, NIGHT_MODE_IDS } from '../src/game/flow/modes/arcadeModes';
import { SIP, biteMode, victimOf } from '../src/game/flow/modes/night/biteMode';
import { echoMode, echoPlaces } from '../src/game/flow/modes/night/echoMode';
import { LAST_LAMP, RELIT, SHOCK, fuseMode } from '../src/game/flow/modes/night/fuseMode';
import { DIZZY_ROUND, spinMode, spinNumber } from '../src/game/flow/modes/night/spinMode';
import { SEGMENTS, fieldById } from '../src/game/rules/board';
import { toScoredDart } from '../src/game/rules/x01';
import { defaultSave } from '../src/game/save/schema';
import { thrown } from './thrown';

const start = <S>(engine: ModeEngine<S>, seats = 2, seed = 5): S => engine.beginVisit(engine.init(arcadeModeFormat(engine.id as NightModeId), seats, seed), 0);
const hit = <S>(engine: ModeEngine<S>, state: S, seat: number, id: string): ApplyResult<S> => {
  const field = fieldById(id);
  return engine.applyDart(state, seat, toScoredDart({ kind: 'stuck', field, score: field.score, point: { x: 0, y: 0 } }), thrown(id));
};

describe('Echolot', () => {
  it('jedes Echo nennt den wahren Abstand, und mit jedem bleiben weniger Verstecke', () => {
    let state = start(echoMode);
    let places = 20;
    for (const n of [20, 6, 11]) {
      if (n === state.prey[0]) continue;
      ({ state } = hit(echoMode, state, 0, `S${n}`));
      const left = echoPlaces(state, 0);
      expect(left).toContain(state.prey[0]);
      expect(left.length).toBeLessThanOrEqual(places);
      places = left.length;
    }
    expect(places).toBeLessThanOrEqual(2);
  });

  it('das Bull verrät fünf Felder, der Fang bringt Punkte und einen neuen Falter woanders', () => {
    const state = start(echoMode);
    const swarm = hit(echoMode, state, 0, 'S25').state.echoes[0][0].swarm;
    expect(swarm).toHaveLength(5);
    expect(swarm).toContain(state.prey[0]);
    const caught = hit(echoMode, state, 0, `T${state.prey[0]}`).state;
    expect(caught.points[0]).toBe(60);
    expect(caught.prey[0]).not.toBe(state.prey[0]);
    expect(caught.echoes[0]).toEqual([]);
  });
});

describe('Licht aus', () => {
  it('jede Zahl zählt einmal, danach gibt es einen Schlag, aber nie unter null', () => {
    const first = hit(fuseMode, start(fuseMode), 0, 'S20').state;
    expect([first.points[0], first.lit.includes(20)]).toEqual([20, false]);
    const shocked = hit(fuseMode, first, 0, 'S20').state;
    expect(shocked.points[0]).toBe(20 - SHOCK);
    expect(hit(fuseMode, { ...shocked, points: [3, 0] }, 0, 'S20').state.points[0]).toBe(0);
  });

  it('das Bull weckt Lampen, die letzte Lampe beendet die Nacht', () => {
    const state = { ...start(fuseMode), lit: [7] };
    expect(hit(fuseMode, state, 0, 'S25').state.lit).toHaveLength(1 + RELIT);
    const end = hit(fuseMode, { ...state, points: [0, 0] }, 0, 'D7');
    expect(end.state.points[0]).toBe(14 + LAST_LAMP);
    expect(end.visitOver).toBe(true);
  });
});

describe('Vampirbiss', () => {
  it('saugt dem Reichsten Punkte ab, Knoblauch schützt davor', () => {
    const state = { ...start(biteMode, 3), points: [0, 60, 90], garlic: [false, false, false], rounds: { ...start(biteMode, 3).rounds, visits: [2, 1, 1] } };
    expect(victimOf(state, 0)).toBe(2);
    const neck = state.necks[0];
    const bitten = hit(biteMode, state, 0, `S${neck}`).state;
    expect(bitten.points).toEqual([neck + SIP, 60, 90 - SIP]);
    expect(bitten.bitten).toEqual({ seat: 2, points: SIP });
    expect(victimOf({ ...state, garlic: [false, false, true] }, 0)).toBe(1);
    expect(hit(biteMode, state, 0, 'S25').state.garlic[0]).toBe(true);
  });
});

describe('Drehwurm', () => {
  it('es zählt die Zahl, die gerade über dem Feld steht', () => {
    const state = { ...start(spinMode), turn: 3 };
    expect(spinNumber(state, 20)).toBe(SEGMENTS[3]);
    const { state: after } = hit(spinMode, state, 0, 'T20');
    expect(after.points[0]).toBe(3 * SEGMENTS[3]);
    expect(after.names).toEqual([`T${SEGMENTS[3]}`]);
    expect(hit(spinMode, state, 0, 'D25').state.points[0]).toBe(50);
  });

  it(`dreht ab Runde ${DIZZY_ROUND} auch zwischen den Darts, für alle gleich`, () => {
    let state = start(spinMode, 1);
    for (let round = 1; round <= DIZZY_ROUND; round += 1) {
      if (round > 1) state = spinMode.beginVisit(state, 0);
      const { turn } = state;
      ({ state } = hit(spinMode, state, 0, 'S1'));
      expect(state.turn === turn).toBe(round < DIZZY_ROUND);
      for (const id of ['S1', 'S1']) ({ state } = hit(spinMode, state, 0, id));
    }
  });
});

describe('Freischalten', () => {
  it('erst nach dem DART-O-MAT, und die Plane zieht man selbst weg', () => {
    const save = defaultSave();
    expect([isNightReady(save), isNightOpen(save)]).toEqual([false, false]);
    save.career.league = { [LEAGUE_FINAL]: 1 };
    expect([isNightReady(save), isNightOpen(save)]).toEqual([true, false]);
    save.arcade = parseArcade({ night: true });
    expect(isNightOpen(save)).toBe(true);
    // Nach dem Zurücksetzen der Karriere hängt sie wieder.
    save.career.league = {};
    expect(isNightOpen(save)).toBe(false);
  });

  it('die vier Spiele zählen nicht zu denen des STRIKE-O-MAT', () => {
    expect(NIGHT_MODE_IDS.filter((id) => (ARCADE_MODE_IDS as readonly string[]).includes(id))).toEqual([]);
  });
});
