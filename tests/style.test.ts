import { describe, expect, it } from 'vitest';
import { createMatch, reduce, type FlowDeps, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, drillFormat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { fieldById, type FieldId } from '../src/game/rules/board';
import { ownGear, plainGear, type Gear } from '../src/game/rpg/gear';
import { STYLE_IDS, STYLE_LEVEL, FULL_CHARGE, boostOf, fitsStyle, newSpark, sparkAfter, toggleSpark, type SparkDart, type StyleId } from '../src/game/rpg/style';
import { PLAYER_LEVELS } from '../src/game/rpg/player';
import { emptyRpg, parseRpg } from '../src/game/rpg/state';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave } from '../src/game/save/schema';
import { ASSIST_IDS, ASSISTS } from '../src/game/throw/assist';
import { sparkLabel } from '../src/ui/hud/matchView';
import { PLAYERS, NO_BODY, measureSet } from '../tools/balance/measureSets';
import { dartSetById } from '../src/game/darts/catalogue';
import { thrown } from './thrown';

const dart = (aimed: FieldId, hit: FieldId | null, rest: Partial<SparkDart> = {}): SparkDart => ({ aimed: fieldById(aimed), hit: hit ? fieldById(hit) : null, plan: null, leftMm: 20, onTime: false, ...rest });
const full = { charge: FULL_CHARGE, armed: false };

const table = (style: StyleId | null, format: MatchFormat = x01Format(301, 'double')) => {
  const gear: Gear = { ...plainGear('stammgast'), ...(style && { style }) };
  const deps: FlowDeps = { engine: engineFor(format.mode), planBotDart: () => thrown('S1') };
  const t = {
    state: createMatch(matchConfig(format, [{ ...humanSeat('Du', 'owner'), gear }], 1), deps),
    effects: [] as string[],
    send: (ev: FlowEvent): void => {
      const step = reduce(t.state, ev, deps);
      t.state = step.state;
      for (const effect of step.effects) if (effect.t === 'sparked') t.effects.push(effect.hit ? 'hit' : 'miss');
    },
    throw: (aimed: string, id = aimed): void => {
      t.send({ t: 'holdStart' });
      t.send({ t: 'release', settled: { ...thrown(id), aim: thrown(aimed).aim } });
      t.send({ t: 'landed', throwId: t.state.throwId });
      while (t.state.phase !== 'aiming' && t.state.phase !== 'result') t.send({ t: 'continue' });
    },
    charge: (): void => void (t.state = { ...t.state, spark: full })
  };
  t.send({ t: 'start' });
  return t;
};

describe('Spielstile', () => {
  it('jeder Stil lädt durch sein eigenes Spiel schneller', () => {
    const fits: Record<StyleId, SparkDart> = { ruhepol: dart('S20', 'S5', { leftMm: 2 }), showman: dart('S20', 'T5'), kracher: dart('S20', 'S5', { onTime: true }), rechner: dart('S20', 'S20') };
    for (const id of STYLE_IDS) {
      const plain = sparkAfter(id, newSpark(), dart('S20', 'S5')).charge;
      expect(plain, id).toBeGreaterThan(newSpark().charge);
      expect(sparkAfter(id, newSpark(), fits[id]).charge, id).toBeGreaterThan(plain);
      expect(sparkAfter(id, full, fits[id]).charge, id).toBe(FULL_CHARGE);
    }
    // Ohne Zeitfenster lädt der Kracher trotzdem.
    expect(sparkAfter('kracher', newSpark(), dart('S20', 'S5', { onTime: null })).charge).toBeGreaterThan(sparkAfter('kracher', newSpark(), dart('S20', 'S5')).charge);
  });

  it('zünden geht nur mit voller Ladung, und zurücknehmen kostet nichts', () => {
    expect(toggleSpark(newSpark()).armed).toBe(false);
    expect(toggleSpark(full)).toEqual({ charge: FULL_CHARGE, armed: true });
    expect(toggleSpark(toggleSpark(full))).toEqual(full);
  });

  it('die Ansage gilt nur für schwere Felder, Plan B nur fürs vorgeschlagene', () => {
    expect(['T20', 'D16', 'D25', 'S25', 'S20'].map((id) => fitsStyle('showman', fieldById(id), null))).toEqual([true, true, true, true, false]);
    expect([fitsStyle('rechner', fieldById('T19'), 'T19'), fitsStyle('rechner', fieldById('T20'), 'T19'), fitsStyle('rechner', fieldById('T20'), null)]).toEqual([true, false, true]);
  });

  it('hilft auf jeder Wurfhilfe, auch auf „Ruhig“', () => {
    for (const id of STYLE_IDS) for (const assist of ASSIST_IDS) {
      const { sway, residual, window } = boostOf(id, assist);
      expect(sway < 1 || residual < 1 || (window > 1 && ASSISTS[assist].timing > 0), `${id} ${assist}`).toBe(true);
    }
    expect(boostOf('kracher', 'ruhig').window).toBe(1);
  });
});

describe('Kniff im Match', () => {
  it('ist nach dem Dart verbraucht, eine getroffene Ansage lädt sofort nach', () => {
    const calm = table('ruhepol');
    calm.charge();
    calm.send({ t: 'spark' });
    expect(calm.state.spark?.armed).toBe(true);
    calm.throw('T20');
    expect(calm.state.spark).toEqual({ charge: 0, armed: false });

    const show = table('showman');
    show.charge();
    show.send({ t: 'spark' });
    show.throw('S20');
    expect(show.state.spark, 'ein einfaches Feld verbraucht nichts').toEqual({ charge: FULL_CHARGE, armed: true });
    show.throw('T20');
    expect(show.state.spark).toEqual(full);
    show.send({ t: 'spark' });
    show.throw('T20', 'S20');
    expect(show.state.spark).toEqual({ charge: 0, armed: false });
    expect(show.effects).toEqual(['hit', 'miss']);
  });

  it('steht im gespeicherten Match und lädt beim Fortsetzen nicht neu', () => {
    const t = table('ruhepol');
    t.throw('T20');
    const loaded = parseMatch(JSON.parse(JSON.stringify(t.state)));
    expect(loaded?.spark).toEqual(t.state.spark);
    expect(parseMatch({ ...t.state, spark: { charge: 900, armed: true } })).toBeNull();
    expect(parseMatch({ ...t.state, seats: [{ ...t.state.seats[0], gear: { ...plainGear('stammgast'), style: 'zauberer' } }] })).toBeNull();
  });

  it('fehlt ohne Stil, in Übungen und beim Ausholen', () => {
    expect(table(null).state.spark).toBeUndefined();
    expect(table('ruhepol', drillFormat('auge')).state.spark).toBeUndefined();
    const t = table('ruhepol');
    t.charge();
    t.send({ t: 'holdStart' });
    t.send({ t: 'spark' });
    expect(t.state.spark?.armed).toBe(false);
  });

  it('der Rechner folgt dem Hinweis über der Scheibe', () => {
    const t = table('rechner', x01Format(301, 'double'));
    t.charge();
    t.send({ t: 'spark' });
    const near: MatchState = { ...t.state, mode: { ...(t.state.mode as object), rests: [40], visit: { startRest: 40, rest: 40, darts: 0 } } };
    expect(sparkLabel(near, fieldById('D20'))).toBe('Plan B: Doppel 20');
    expect(sparkLabel(near, fieldById('S5'))).toBe('Plan B: nur auf Doppel 20');
  });

  it('gibt es ab Stufe 5, nie bei gleichen Bedingungen, und kaputte Stände verlieren nur den Stil', () => {
    const save = defaultSave();
    save.rpg = { ...emptyRpg(PLAYER_LEVELS[STYLE_LEVEL - 2]), style: 'kracher' };
    expect(ownGear(save).style).toBeUndefined();
    save.rpg.xp = PLAYER_LEVELS[STYLE_LEVEL - 1];
    expect(ownGear(save).style).toBe('kracher');
    expect(plainGear('stammgast').style).toBeUndefined();
    expect(parseRpg({ xp: 500, style: 'kracher' }).style).toBe('kracher');
    expect(parseRpg({ xp: 500, style: 'zauberer' })).toMatchObject({ xp: 500 });
    expect(parseRpg({ xp: 500, style: 'zauberer' }).style).toBeUndefined();
  });

  it('ein Bot am Tisch bekommt nie einen', () => {
    const format = x01Format(301, 'double');
    const state = createMatch(matchConfig(format, [{ ...humanSeat('Du', 'owner'), gear: { ...plainGear('stammgast'), style: 'ruhepol' } }, botSeat('Mia', 'mia')], 1), { engine: engineFor('x01'), planBotDart: () => thrown('S1') });
    expect(state.seats.map(({ gear }) => gear?.style)).toEqual(['ruhepol', undefined]);
  });

  it('kein Stil ist mehr als zwei Prozentpunkte stärker als ein anderer', () => {
    const { stats } = dartSetById('stammgast');
    const plain = measureSet(stats, PLAYERS[1], 'normal', 900, 7);
    const gains = STYLE_IDS.map((style) => measureSet(stats, PLAYERS[1], 'normal', 900, 7, { ...NO_BODY, style, use: 'finish' }) / plain - 1);
    expect(Math.max(...gains) - Math.min(...gains)).toBeLessThan(0.02);
    expect(Math.min(...gains)).toBeGreaterThan(-0.005);
  });
});
