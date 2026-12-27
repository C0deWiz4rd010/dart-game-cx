import { describe, expect, it } from 'vitest';
import { ARM_MS, drillDouble, drillMode, drillNumber, drillStrain, drillView, hitsSpot, spotsOf, waterLeft, type DrillState } from '../src/game/flow/modes/drillMode';
import { drillFormat, engineFor, humanSeat, isTraining, matchConfig } from '../src/game/flow/matchSetup';
import { startRecorder } from '../src/game/career/stats';
import { SOFT } from '../src/game/rules/board';
import { dartSetById } from '../src/game/darts/catalogue';
import { DRILLS, ENOUGH_THROWS, advise, starsFor, withFault } from '../src/game/rpg/drills';
import { SKILL_LEVELS } from '../src/game/rpg/player';
import { SKILL_IDS, emptyRpg, parseRpg, type Faults, type RpgState, type SkillId } from '../src/game/rpg/state';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { measureDrill } from '../tools/balance/measureDrills';
import { PLAYERS } from '../tools/balance/measureSets';
import { thrown } from './thrown';

const start = (drill: SkillId, seed = 7): DrillState => drillMode.init(drillFormat(drill), 1, seed);
/** Wurf auf eine Stelle, mit Schwanken, Haltedauer und Zeitfehler. */
const at = (x: number, y: number, { sway = { x: 0, y: 0 }, ring = 1, errorMs = 0 } = {}): SettledThrow => {
  const base = thrown();
  return {
    ...base, aim: { x, y }, settled: { ...base.settled, point: { x, y } },
    breakdown: { swayMm: sway, timingMm: 0, residualMm: { x: 0, y: 0 }, timing: { rawMs: errorMs, errorMs, effectiveMs: errorMs, excessMs: 0, ringIndex: ring } }
  };
};
const throwAt = (state: DrillState, wurf: SettledThrow, fieldId = 'MISS') => drillMode.applyDart(state, 0, { fieldId: fieldId as never, bounced: false, points: 0 } as never, wurf);

describe('Dosenwerfen', () => {
  it('stellt nach jedem Treffer eine kleinere Dose woanders hin', () => {
    let state = start('auge');
    let before = spotsOf(state)[0];
    for (let n = 1; n <= 9; n += 1) {
      const result = throwAt(state, at(before.x, before.y));
      expect(result.state.score).toBe(n);
      expect(result.sessionOver).toBe(n === 9);
      const next = spotsOf(result.state)[0];
      if (n < 9) expect(next.h).toBeLessThan(before.h);
      expect(next.id).not.toBe(before.id);
      [state, before] = [result.state, next];
    }
    expect(starsFor('auge', state.score)).toBe(3);
  });

  it('lässt die Dose nach einem Fehlwurf stehen und bleibt ganz auf der Scheibe', () => {
    const state = start('auge');
    const missed = throwAt(state, at(400, 400)).state;
    expect(spotsOf(missed)).toEqual(spotsOf(state));
    for (let seed = 0; seed < 200; seed += 1) {
      const [{ x, y, w, h }] = spotsOf(start('auge', seed));
      expect(Math.hypot(Math.abs(x) + w, Math.abs(y) + h)).toBeLessThan(205);
    }
  });
});

describe('Ballonwand', () => {
  it('hängt nach sechs Treffern eine neue Traube auf und endet mit der Uhr', () => {
    let state = start('arm');
    expect(spotsOf(state)).toHaveLength(6);
    for (let n = 1; n <= 6; n += 1) {
      const [spot] = spotsOf(state);
      state = throwAt(state, at(spot.x, spot.y)).state;
      expect(spotsOf(state)).toHaveLength(n === 6 ? 6 : 6 - n);
    }
    expect(drillMode.timeLimitMs?.(state)).toBe(ARM_MS);
    expect(drillMode.onTimeout?.(state)).toMatchObject({ sessionOver: true, unitWonBy: 0 });
    expect(drillMode.onTimeout?.(start('arm'))).toMatchObject({ sessionOver: true, unitWonBy: null });
  });

  it('trifft nur im Oval', () => {
    const spot = { id: 'b', kind: 'ballon' as const, x: 0, y: 0, w: 33, h: 40 };
    expect(hitsSpot(spot, { x: 0, y: 39 })).toBe(true);
    expect(hitsSpot(spot, { x: 30, y: 36 })).toBe(false);
    expect(hitsSpot({ ...spot, kind: 'dose' }, { x: 30, y: 36 })).toBe(true);
  });
});

describe('Die übrigen Übungen', () => {
  it('Wasserglas: Nähe zählt, zu kurzes Halten nicht', () => {
    const state = start('ruhe');
    expect(throwAt(state, at(3, 0)).state).toMatchObject({ score: 3, last: 3 });
    expect(throwAt(state, at(3, 0, { sway: { x: 9, y: 0 } })).state.score).toBe(2);
    expect(throwAt(state, at(3, 0, { sway: { x: 40, y: 0 } })).state.score).toBe(0);
    const short = throwAt(state, at(0, 0, { ring: 0 })).state;
    expect(short).toMatchObject({ score: 0, last: -1 });
    expect(waterLeft(state)).toBe(1);
    expect(waterLeft(short)).toBeCloseTo(5 / 6);
  });

  it('Metronom: nur der Zeitpunkt zählt', () => {
    const state = start('timing');
    expect([0, 17, -30, 70, 90].map((errorMs) => throwAt(state, at(400, 0, { errorMs })).state.score)).toEqual([3, 3, 2, 1, 0]);
  });

  it('Letzter Pfeil: ein Dart je Aufnahme, das Doppel bringt vier, die Zahl einen Punkt', () => {
    const state = start('nerven');
    const wanted = drillDouble(state);
    expect(throwAt(state, at(0, 0), wanted)).toMatchObject({ visitOver: true, state: { score: 4 } });
    expect(throwAt(state, at(0, 0), wanted.replace('D', 'S')).state.score).toBe(1);
    expect(drillStrain(state)).toMatchObject({ finishing: true, sway: 1.35 });
  });

  it('Marathon: 30 Darts, nie zweimal dieselbe Zahl, der Arm wird schwerer', () => {
    let state = start('ausdauer');
    const numbers: number[] = [];
    for (let n = 0; n < 30; n += 1) {
      numbers.push(drillNumber(state));
      const result = throwAt(state, at(0, 0), `S${drillNumber(state)}`);
      expect(result.sessionOver).toBe(n === 29);
      state = result.state;
    }
    expect(state.score).toBe(30);
    numbers.slice(1).forEach((n, i) => expect(n).not.toBe(numbers[i]));
    expect(new Set(numbers).size).toBeGreaterThan(8);
    expect(drillStrain(state).sway).toBeCloseTo(1.5);
  });

  it('zeigt nur, was zur Übung gehört', () => {
    expect(drillView(start('ruhe'))).toMatchObject({ water: 1, beat: false, spots: [] });
    expect(drillView(start('timing'))).toMatchObject({ water: null, beat: true, spots: [] });
    expect(SOFT.fieldAt({ x: 0, y: 0 }).ring).toBe('bull');
  });
});

describe('Sterne', () => {
  const dart = dartSetById('stammgast').stats;
  it.each(SKILL_IDS)('%s: ein schwacher Spieler schafft meist einen Stern, ein guter mindestens zwei', (id) => {
    const [weak, good] = PLAYERS.map((player) => measureDrill(id, player, dart, 'normal', 300));
    expect(1 - weak.stars[0]).toBeGreaterThan(0.65);
    expect(weak.stars[3]).toBeLessThan(0.1);
    expect(good.stars[2] + good.stars[3]).toBeGreaterThan(0.75);
    expect(good.stars[3]).toBeGreaterThan(0.25);
  });

  it('die Grenzen steigen und sind erreichbar', () => {
    for (const { stars, most } of Object.values(DRILLS)) {
      expect(stars[0] < stars[1] && stars[1] < stars[2]).toBe(true);
      if (most !== null) expect(stars[2]).toBeLessThanOrEqual(most);
    }
  });
});

describe('Lottes Rat', () => {
  const faults = (more: Partial<Faults>): Faults => ({ throws: 40, spread: 100, sway: 200, timing: 180, finish: 0, tired: 0, ...more });
  const having = (more: Partial<RpgState>): RpgState => ({ ...emptyRpg(), ...more });

  it('nennt die Übung zum größten Fehler', () => {
    expect(advise(having({ faults: faults({ spread: 200 }) }))).toEqual({ id: 'auge', why: 'spread' });
    expect(advise(having({ faults: faults({ sway: 300 }) }))).toEqual({ id: 'ruhe', why: 'sway' });
    expect(advise(having({ faults: faults({ timing: 300 }) }))).toEqual({ id: 'timing', why: 'timing' });
    expect(advise(having({ faults: faults({ finish: 12 }) }))).toEqual({ id: 'nerven', why: 'finish' });
    expect(advise(having({ faults: faults({ tired: 20 }) }))).toEqual({ id: 'ausdauer', why: 'tired' });
    const skills = { ...emptyRpg().skills, timing: SKILL_LEVELS[2] };
    expect(advise(having({ skills, faults: faults({ timing: 300 }) }))).toEqual({ id: 'arm', why: 'timing' });
  });

  it('kommt ohne Würfe aus und schweigt, wenn alles ausgereizt ist', () => {
    expect(advise(having({}))?.why).toBe('lowest');
    expect(advise(having({ faults: faults({ throws: ENOUGH_THROWS - 1, sway: 900 }) }))?.why).toBe('lowest');
    const full = Object.fromEntries(SKILL_IDS.map((id) => [id, SKILL_LEVELS[6]])) as RpgState['skills'];
    expect(advise(having({ skills: full, faults: faults({}) }))).toBeNull();
  });

  it('vergisst alte Würfe und übersteht Speichern und kaputte Stände', () => {
    let seen: Faults | undefined;
    for (let i = 0; i < 400; i += 1) seen = withFault(seen, { swayMm: { x: 3, y: 4 }, timingMm: 2, residualMm: { x: 0, y: 1 } });
    expect(seen?.throws).toBeLessThan(60);
    expect((seen?.sway ?? 0) / (seen?.throws ?? 1)).toBeCloseTo(5);
    expect(parseRpg(JSON.parse(JSON.stringify(having({ faults: seen })))).faults).toEqual(seen);
    expect(parseRpg({ faults: { throws: 'viele', sway: -3 } }).faults).toEqual({ throws: 0, spread: 0, sway: 0, timing: 0, finish: 0, tired: 0 });
    expect(parseRpg({}).faults).toBeUndefined();
  });
});

it('Übungen werden weder gespeichert noch in der Statistik gezählt', () => {
  expect([isTraining('drill'), isTraining('practice'), isTraining('x01')]).toEqual([true, true, false]);
  expect(engineFor('drill').id).toBe('drill');
  expect(engineFor('drill').score).toBeUndefined();
  const cfg = matchConfig(drillFormat('auge'), [humanSeat('Ich', 'owner')], 1);
  expect(startRecorder({ ...cfg } as never, { day: '2026-12-26', goalId: null, assist: 'normal' })).toBeNull();
});

describe('Nacharbeit zur Prüfung', () => {
  it('rät nicht wegen einzelner vergebener Schlusswürfe zu Nerven', () => {
    const base = { throws: 58, spread: 100, sway: 100, timing: 900, tired: 0 };
    expect(advise({ ...emptyRpg(), faults: { ...base, finish: 4 } })?.id).not.toBe('nerven');
    expect(advise({ ...emptyRpg(), faults: { ...base, finish: 20 } })?.id).toBe('nerven');
  });
});

describe('Offene Spiele von vor den Talenten', () => {
  it('bleiben lesbar, weil neue Felder nur mit Talent im Stand stehen', () => {
    for (const [mode, keys] of [['boss', ['extraMs', 'glimpseMs']], ['memory', ['showMs']], ['jackpot', ['second']]] as const) {
      const fresh = engineFor(mode).init({ mode, legsToWin: 1, setsToWin: 1 } as never, 2, 1) as Record<string, unknown>;
      for (const key of keys) expect(key in fresh, `${mode}.${key}`).toBe(false);
    }
  });
});
