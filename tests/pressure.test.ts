import { describe, expect, it } from 'vitest';
import { careerConfig, startCup, type CareerMatch } from '../src/game/career/career';
import { opponentOf } from '../src/game/career/ladder';
import { pressureFor } from '../src/game/career/stage';
import { createMatch, reduce, type FlowDeps, type FlowEvent, type MatchState, type SeatConfig } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { BREATH, SWAY_UP, WINDOW_DOWN, canBreathe, canCall, feltBy, isPulse, loadOf, shareOf, underPressure, withCorner, type Pulse } from '../src/game/flow/pressure';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { NO_TWEAK, coolOf, ownGear, plainGear } from '../src/game/rpg/gear';
import { emptyRpg } from '../src/game/rpg/state';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { thrown } from './thrown';

const format = (pressure: MatchFormat['pressure'] = { stage: 0 }, start: 301 | 501 = 501): MatchFormat => ({ ...x01Format(start, 'double', 2), ...(pressure && { pressure }) });
const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: () => thrown('S1') };

const table = (fmt: MatchFormat, seats: SeatConfig[] = [{ ...humanSeat('Du', 'owner'), gear: plainGear('stammgast') }, humanSeat('Gast', 'guest')]) => {
  const t = {
    state: createMatch(matchConfig(fmt, seats, 1), deps),
    send: (ev: FlowEvent): void => void (t.state = reduce(t.state, ev, deps).state),
    ready: (): void => {
      while (t.state.phase !== 'aiming' && t.state.phase !== 'result') t.send({ t: 'continue' });
    },
    visit: (...ids: string[]): void => ids.forEach((id) => {
      t.send({ t: 'holdStart' });
      t.send({ t: 'release', settled: thrown(id) });
      t.send({ t: 'landed', throwId: t.state.throwId });
      t.ready();
    }),
    rests: (...rests: number[]): void => void (t.state = { ...t.state, mode: { ...(t.state.mode as X01State), rests, visit: { ...(t.state.mode as X01State).visit, rest: rests[0] } } as never })
  };
  t.send({ t: 'start' });
  t.ready();
  return t;
};
const raw = (state: MatchState, seat = 0): number => loadOf(state, seat)!.raw;

describe('Druck', () => {
  it('die Ecke beruhigt einmal im Match, nicht je Aufnahme', () => {
    const pulse: Pulse = { swing: [30, 10], why: ['ball', null], breathed: false };
    const calm = withCorner(pulse, 0);
    expect(calm.swing).toEqual([-5, 10]);
    expect(calm.called).toBe(true);
    expect(isPulse(calm, 2)).toBe(true);
    const state = { phase: 'aiming', paused: false, pulse, format: { pressure: { stage: 15, corner: 'heinz' } } } as unknown as MatchState;
    expect(canCall(state, 0.5)).toBe(true);
    expect(canCall({ ...state, pulse: calm }, 0.5)).toBe(false);
    expect(canCall({ ...state, format: { ...state.format, pressure: { stage: 15 } } }, 0.5)).toBe(false);
  });

  it('wächst mit Ort und Runde und bleibt zwischen 0 und 100', () => {
    expect(raw(table(format()).state)).toBe(0);
    expect(raw(table(format({ stage: 15 })).state)).toBe(15);
    expect(loadOf(table(format({ stage: 15, round: 'final' })).state, 0)).toMatchObject({ raw: 30 });
    const { state } = table(format({ stage: 30, round: 'final' }));
    for (const swing of [-30, 50]) expect(raw({ ...state, pulse: { ...state.pulse!, swing: [swing, swing] } })).toBe(swing < 0 ? 15 : 95);
  });

  it('eine 180 trifft den anderen und beruhigt den, der sie wirft', () => {
    const t = table(format({ stage: 30 }));
    t.visit('T20', 'T20', 'T20');
    expect(raw(t.state, 0)).toBe(10);
    expect(raw(t.state, 1)).toBe(50);
    expect(loadOf(t.state, 1)!.why).toEqual(['stage', 'max']);
    // Mit jeder eigenen Aufnahme verblasst der Schreck.
    t.visit('S1', 'S1', 'S1');
    expect(raw(t.state, 1)).toBe(40);
  });

  it('Matchdart, Überwerfen und verpasstes Doppel machen nervös', () => {
    const t = table(format());
    t.state = { ...t.state, unitsWon: [1, 0] };
    t.rests(40, 501);
    expect(loadOf(t.state, 0)).toEqual({ raw: 20, why: ['ball'] });
    expect(loadOf(t.state, 1)).toEqual({ raw: 20, why: ['danger'] });
    t.visit('S20');
    expect(t.state.pulse!.swing[0]).toBe(8);
    t.visit('T20');
    // Verpasst und überworfen, danach verblasst die Hälfte.
    expect(t.state.pulse!.swing[0]).toBeGreaterThanOrEqual(8);
    expect(t.state.pulse!.why[0]).toBe('bust');
  });

  it('Luft holen geht einmal je Aufnahme und nicht mit erhobener Hand', () => {
    const t = table(format({ stage: 30 }));
    t.send({ t: 'holdStart' });
    t.send({ t: 'breathe' });
    expect(raw(t.state)).toBe(30);
    t.send({ t: 'holdCancel' });
    expect(canBreathe(t.state, 0.3)).toBe(true);
    expect(canBreathe(t.state, 0.1)).toBe(false);
    t.send({ t: 'breathe' });
    t.send({ t: 'breathe' });
    expect(raw(t.state)).toBe(30 - BREATH);
    expect(canBreathe(t.state, 0.3)).toBe(false);
    t.visit('S1', 'S1', 'S1');
    expect(t.state.pulse!.breathed).toBe(false);
  });

  it('Fortsetzen ergibt denselben Puls, Unsinn wird abgewiesen, alte Stände gehen weiter', () => {
    const t = table(format({ stage: 15 }));
    t.visit('T20', 'T20', 'T20');
    const kept = parseMatch(JSON.parse(JSON.stringify(t.state)))!;
    expect(loadOf(kept, 1)).toEqual(loadOf(t.state, 1));
    expect(parseMatch(JSON.parse(JSON.stringify({ ...t.state, pulse: { swing: [900, 0], why: [null, null], breathed: false } })))).toBeNull();
    const { pressure: _, ...plain } = format();
    const old = table(plain).state;
    expect(old.pulse).toBeUndefined();
    expect(loadOf(old, 0)).toBeNull();
    expect(feltBy(old, 0, 'profi')).toBe(0);
    expect(reduce(old, { t: 'breathe' }, deps).state).toBe(old);
  });

  it('Nerven dämpfen am stärksten, und ganz kalt bleibt niemand', () => {
    const [nerve, cool, stability] = [shareOf({ nerve: 6 }), shareOf({ cool: 1 }), shareOf({ stability: 90 })];
    expect(nerve).toBeLessThan(cool);
    expect(cool).toBeLessThan(stability);
    expect(stability).toBeLessThan(1);
    expect(shareOf({ nerve: 6, cool: 1, stability: 100 })).toBeGreaterThanOrEqual(0.2);
    const veteran = defaultSave();
    veteran.rpg = { ...emptyRpg(1e6), iced: 20 };
    veteran.career = { ...veteran.career, cupsWon: 5 };
    expect(coolOf(veteran)).toBe(1);
    expect(coolOf(defaultSave())).toBe(0);
    expect(ownGear(veteran).cool).toBe(1);
  });

  it('ist höchstens ein Malus: volle Last, mehr Schwanken und weniger Zeit', () => {
    expect(underPressure(NO_TWEAK, 0)).toBe(NO_TWEAK);
    const worst = underPressure(NO_TWEAK, 1);
    expect(worst.sway / NO_TWEAK.sway).toBeCloseTo(1 + SWAY_UP);
    expect(worst.window / NO_TWEAK.window).toBeCloseTo(1 - WINDOW_DOWN);
    expect({ ...worst, sway: 0, window: 0 }).toEqual({ ...NO_TWEAK, sway: 0, window: 0 });
  });

  it('ist zu zweit und bei gleichen Bedingungen für alle gleich, Wurfhilfen halbieren ihn', () => {
    const strong = { ...plainGear('stammgast'), nerve: 6, cool: 1 };
    const pair = table(format({ stage: 30 }), [{ ...humanSeat('Du', 'owner'), gear: strong }, { ...humanSeat('Gast', 'guest'), gear: plainGear('stammgast') }]).state;
    expect(feltBy(pair, 0, 'normal')).toBe(feltBy(pair, 1, 'normal'));
    const solo = table(format({ stage: 30 }), [{ ...humanSeat('Du', 'owner'), gear: strong }, botSeat('Rex', 'rex')]).state;
    expect(feltBy(solo, 0, 'normal')).toBeLessThan(0.15);
    const fair: MatchState = { ...solo, format: { ...solo.format, fair: true } };
    expect(feltBy(fair, 0, 'normal')).toBeCloseTo(0.3);
    for (const easy of ['locker', 'ruhig'] as const) expect(feltBy(fair, 0, easy)).toBeCloseTo(0.15);
  });
});

describe('Wo es um etwas geht', () => {
  const save = defaultSave();
  const seats = [humanSeat('Du', 'owner'), botSeat('Heinz', 'heinz')];
  const x01 = x01Format(501, 'double', 2);

  it('freies Spiel wiegt nichts, Übung, Automat und Geister haben gar keinen Druck', () => {
    expect(pressureFor(save, null, x01, seats)).toEqual({ stage: 0 });
    expect(pressureFor(save, null, x01, seats.slice(0, 1))).toBeUndefined();
    expect(pressureFor(save, null, { mode: 'drill' }, seats)).toBeUndefined();
    expect(pressureFor(save, null, { mode: 'killer' }, seats)).toBeUndefined();
    expect(pressureFor(save, null, x01, [seats[0], { ...seats[1], ghost: [] as never }])).toBeUndefined();
  });

  it('im Turnier steigt er mit jeder Runde', () => {
    const at = (round: number) => {
      const career = startCup({ ...save.career, tier: 'stadt' });
      const match: CareerMatch = { id: 'cup:1:0', kind: 'cup', opponent: opponentOf(career, 'rex'), format: x01 };
      return pressureFor({ ...save, career: { ...career, cup: { ...career.cup!, round } } }, match, x01, careerConfig(match, seats[0], 1).seats);
    };
    expect([0, 1, 2].map(at)).toEqual([{ stage: 15 }, { stage: 15, round: 'semi' }, { stage: 15, round: 'final' }]);
  });

  it('lässt sich abschalten, und das übersteht das Speichern', () => {
    const off = { ...save, settings: { ...save.settings, pressure: false as const } };
    expect(pressureFor(off, null, x01, seats)).toBeUndefined();
    expect(parseSave(JSON.parse(JSON.stringify(off)))!.settings.pressure).toBe(false);
    expect('pressure' in parseSave(JSON.parse(JSON.stringify(save)))!.settings).toBe(false);
  });
});
