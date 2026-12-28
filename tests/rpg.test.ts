import { TraitWatch } from '../src/game/rpg/traitWatch';
import { RANK_XP } from '../src/game/career/fieldStats';
import { describe, expect, it } from 'vitest';
import { COINS, bookRecord, buy, dailyCoins, priceOf, UNLOCKS } from '../src/game/career/career';
import { emptied, record, startRecorder } from '../src/game/career/stats';
import { DART_SETS, dartSetById } from '../src/game/darts/catalogue';
import { emptySetStats } from '../src/game/darts/setStats';
import { createMatch, type FlowEffect } from '../src/game/flow/matchFlow';
import { TEST_FORMAT, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { practiceMode, type PracticeState } from '../src/game/flow/modes/practiceMode';
import { MISS_FIELD, fieldById } from '../src/game/rules/board';
import { createRng } from '../src/game/rules/rng';
import { toScoredDart } from '../src/game/rules/x01';
import { MAX_STAT, MIN_STAT, NO_TWEAK, dressedSet, TRAIT_EFFECT, gearFor, isGear, lookKey, ownGear, plainGear, statSources, tweakOf, validPolish, withGear } from '../src/game/rpg/gear';
import { NO_PARTS, PARTS, PART_KINDS, partKey, type Parts } from '../src/game/rpg/parts';
import { FULL_PRACTICE, MAX_LEVEL, MAX_SKILL, PLAYER_LEVELS, SKILL_LEVELS, playerLevel, practise, rpgOf, skillLevel } from '../src/game/rpg/player';
import { PAIRS, TALENT_IDS, canLearn, canRelearn, freePoints, learn, relearn, talentPoints } from '../src/game/rpg/talents';
import { MAX_SET_LEVEL, SET_LEVELS, polishPoints, setLevel } from '../src/game/rpg/setLevel';
import { SKILL_IDS, STAT_IDS, TRAIT_IDS, emptyGear, emptyRpg, parseRpg } from '../src/game/rpg/state';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { STAT_BUDGET, throwParams } from '../src/game/throw/dartStats';
import { settleLanding, type SettledThrow } from '../src/game/throw/settleLanding';
import { swayAt, swayPhases } from '../src/game/throw/sway';
import { rpgDe } from '../src/ui/texts/rpg.de';
import { POLISHES, fullBody, grown } from '../tools/balance/measureGrowth';
import { MAX_BAND, PLAYERS, measureSet } from '../tools/balance/measureSets';

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** Spielstand mit einem Set auf dieser Stufe. */
const at = (level: number, setId = 'stammgast'): SaveV2 => {
  const save = defaultSave();
  save.owner.dart.barrelId = setId;
  save.setStats = { [setId]: { ...emptySetStats(), darts: SET_LEVELS[level - 1] } };
  return save;
};
const full = (save: SaveV2): SaveV2 => ({ ...save, rpg: { ...rpgOf(save), skills: Object.fromEntries(SKILL_IDS.map((id) => [id, 999])) as Record<(typeof SKILL_IDS)[number], number> } });

describe('Werte aus Set, Schliff, Teilen und Training', () => {
  it('ohne Ausbau wirft jedes Set genau wie bisher', () => {
    for (const set of DART_SETS) {
      const save = defaultSave();
      save.owner.dart.barrelId = set.id;
      expect(ownGear(save)).toEqual({ set: set.id, stats: set.stats, nerve: 0, stamina: 0, trait: null });
      expect(plainGear(set.id).stats).toEqual(set.stats);
      expect(lookKey(dressedSet(save, set.id))).toBe(lookKey(set));
    }
    expect(tweakOf({ nerve: 0, stamina: 0, trait: null }, { dart: 2, missed: true, aimed: fieldById('D20'), finishing: true, again: true, visit: 9 })).toEqual(NO_TWEAK);
  });

  it('bleibt zwischen 40 und 90, Training hebt höchstens 6, Schliff zusammen höchstens 4', () => {
    for (const set of DART_SETS) {
      const save = full(at(MAX_SET_LEVEL, set.id));
      save.rpg = withGear(save, set.id, { polish: ['precision', 'precision', 'precision', 'speed', 'speed'] });
      const sources = statSources(save, set);
      for (const id of STAT_IDS) {
        expect(sources[id].total).toBeGreaterThanOrEqual(MIN_STAT);
        expect(sources[id].total).toBeLessThanOrEqual(MAX_STAT);
        expect(sources[id].training).toBe(MAX_SKILL);
      }
      expect(sum(STAT_IDS.map((id) => sources[id].polish))).toBeLessThanOrEqual(4);
      expect(sources.precision.polish).toBe(2);
    }
  });

  it('Schliffpunkte gelten nur, soweit die Stufe reicht', () => {
    expect(Array.from({ length: MAX_SET_LEVEL }, (_, i) => polishPoints(i + 1))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 4]);
    expect(validPolish(['speed', 'speed', 'speed', 'precision'], 10)).toEqual(['speed', 'speed', 'precision']);
    expect(validPolish(['speed', 'precision'], 3)).toEqual(['speed']);
  });

  it('Teile verschieben nur, zusammen bleibt das Budget gleich', () => {
    expect(PARTS).toHaveLength(15);
    for (const { up, down, id, kind, look } of PARTS) {
      expect(up, id).not.toBe(down);
      expect(Object.keys(look), id).toEqual([kind]);
      expect(rpgDe.bench.parts[id], id).toBeTruthy();
      expect(UNLOCKS.some((unlock) => unlock.id === partKey(id)), id).toBe(true);
    }
    const save = defaultSave();
    const parts: Parts = { tip: 'nadelspitze', shaft: 'langschaft', flight: 'schmalfluegel' };
    save.rpg = withGear(save, 'stammgast', { parts });
    const { stats } = ownGear(save);
    expect(sum(STAT_IDS.map((id) => stats[id]))).toBe(STAT_BUDGET);
    expect(stats).toMatchObject({ precision: 68, stability: 69, speed: 64, forgiveness: 59 });
    const worn = dressedSet(save, 'stammgast');
    expect([worn.tip.shape, worn.shaft.lengthMm, worn.flight.shape]).toEqual(['needle', 48, 'slim']);
    expect(dartSetById('stammgast').tip.shape).toBe('classic');
  });

  it('Veredelung ab Stufe 5, Eigenart ab 7, Gravur ab 10', () => {
    const with_ = (level: number): SaveV2 => {
      const save = at(level);
      save.owner.name = 'Mara';
      save.rpg = withGear(save, 'stammgast', { finish: 'gold', trait: 'magnetisch' });
      return save;
    };
    expect(dressedSet(with_(4), 'stammgast').look).toBeUndefined();
    expect(dressedSet(with_(5), 'stammgast').look).toEqual({ finish: 'gold', engraved: null });
    expect(dressedSet(with_(10), 'stammgast').look).toEqual({ finish: 'gold', engraved: 'Mara' });
    expect([6, 7].map((level) => ownGear(with_(level)).trait)).toEqual([null, 'magnetisch']);
  });
});

describe('Eigenarten und Fertigkeiten im Augenblick', () => {
  const calm = { dart: 1, missed: false, aimed: fieldById('S20'), finishing: false, again: false, visit: 2 };
  const best = { nerve: 6, stamina: 6 };

  it('jede Eigenart hilft genau in ihrem Augenblick und nie zum Nachteil', () => {
    const moments = [calm, { ...calm, missed: true }, { ...calm, dart: 0 }, { ...calm, dart: 2 }, { ...calm, aimed: fieldById('D25') }, { ...calm, aimed: fieldById('D16') }];
    for (const trait of TRAIT_IDS) {
      const tweaks = moments.map((moment) => tweakOf({ nerve: 0, stamina: 0, trait }, moment));
      for (const tweak of tweaks) {
        expect(tweak.sway <= 1 && tweak.residual <= 1 && tweak.bounce <= 1 && tweak.window >= 1 && tweak.tiredMs >= NO_TWEAK.tiredMs, trait).toBe(true);
      }
      if (trait !== 'gluecksbringer') expect(tweaks.some((tweak) => JSON.stringify(tweak) !== JSON.stringify(NO_TWEAK)), trait).toBe(true);
    }
  });

  it('Nerven wirken nur beim Schlusswurf', () => {
    expect(tweakOf({ ...best, trait: null }, calm).sway).toBe(1);
    expect(tweakOf({ ...best, trait: null }, { ...calm, finishing: true }).sway).toBeCloseTo(0.91);
  });

  it('wird ab Set-Stufe 9 stärker, in jedem ihrer Augenblicke', () => {
    const save = at(9);
    save.rpg = withGear(save, 'stammgast', { trait: 'doppelnase' });
    expect(ownGear(save).traitUp).toBe(true);
    expect(ownGear(at(8)).traitUp).toBeUndefined();
    const second = { ...calm, aimed: fieldById('D16'), again: true };
    const [plain, better] = [undefined, true as const].map((traitUp) => tweakOf({ nerve: 0, stamina: 0, trait: 'doppelnase', ...(traitUp && { traitUp }) }, second));
    expect(better.sway).toBeLessThan(plain.sway);
    expect(better.residual).toBeLessThan(plain.residual);
    for (const effect of Object.values(TRAIT_EFFECT)) for (const [now, later] of Object.values(effect)) expect(later).not.toBe(now);
  });

  it('leuchtet nur, wenn sie auch hilft, und merkt sich das verfehlte Doppel', () => {
    const watch = new TraitWatch();
    const gear = { ...plainGear('stammgast'), trait: 'fruehstarter' as const };
    expect(watch.isOn(gear, { ...calm, dart: 0 }, 'normal')).toBe(true);
    expect(watch.isOn(gear, { ...calm, dart: 0 }, 'ruhig')).toBe(false);
    expect(watch.isOn(gear, calm, 'normal')).toBe(false);
    expect(watch.isOn(undefined, calm, 'normal')).toBe(false);
    watch.landed(fieldById('D16'), 'S16');
    expect([watch.isAgain(fieldById('D16')), watch.isAgain(fieldById('D8'))]).toEqual([true, false]);
    watch.landed(fieldById('D16'), 'D16');
    expect(watch.isAgain(fieldById('D16'))).toBe(false);
  });

  it('Ausdauer hält den Arm länger frisch', () => {
    const { tiredMs } = tweakOf({ ...best, trait: null }, calm);
    const phases = swayPhases(createRng(4));
    const size = (tired?: number): number => Math.hypot(...Object.values(swayAt(6000, 10, phases, tired)));
    expect(size(tiredMs)).toBeLessThan(size());
    expect(size(NO_TWEAK.tiredMs)).toBe(size());
  });

  it('„Magnetisch“ lässt weniger Darts abprallen', () => {
    const count = (bounceTimes?: number): number => {
      let n = 0;
      for (let seed = 0; seed < 4000; seed += 1) if (settleLanding({ x: 0, y: 170 }, [], { bounce: true, ...(bounceTimes !== undefined && { bounceTimes }) }, createRng(seed)).kind === 'bounce') n += 1;
      return n;
    };
    expect(count(0.4)).toBeLessThan(0.6 * count());
    expect(count(0.4)).toBeGreaterThan(0);
  });
});

describe('Wachstum bleibt im Rahmen', () => {
  it.each(PLAYERS.map((player) => [player.id, player] as const))('%s: am Ende spürbar besser, aber höchstens 10 Prozent', (_, player) => {
    const plain = measureSet(grown('stammgast', 0), player, 'normal', 500, 5);
    const ends = POLISHES.map((polish) => measureSet(grown('stammgast', 1, polish), player, 'normal', 500, 5));
    expect(Math.max(...ends) / plain).toBeLessThan(1.1);
    expect(Math.min(...ends) / plain).toBeGreaterThan(1.015);
  });

  it.each(PLAYERS.map((player) => [player.id, player] as const))('%s: auch mit Nerven, Ausdauer und der stärksten Eigenart höchstens 10 Prozent', (_, player) => {
    const plain = measureSet(grown('stammgast', 0), player, 'normal', 1500, 5);
    const dart = grown('stammgast', 1, ['precision', 'precision', 'forgiveness', 'forgiveness']);
    const ends = TRAIT_IDS.map((trait) => measureSet(dart, player, 'normal', 1500, 5, fullBody(trait)));
    expect(Math.max(...ends) / plain).toBeLessThan(1.1);
  });

  it('keine Zusammenstellung von Teilen ist überall die beste', () => {
    const builds: Parts[] = [{ ...NO_PARTS }, ...PARTS.map(({ id, kind }) => ({ ...NO_PARTS, [kind]: id }))];
    const wins = PLAYERS.map((player) => {
      const averages = builds.map((parts) => measureSet(grown('stammgast', 0, [], parts), player, 'normal', 500, 9));
      expect((Math.max(...averages) - Math.min(...averages)) / averages[0]).toBeLessThan(MAX_BAND);
      return averages.indexOf(Math.max(...averages));
    });
    expect(wins).toHaveLength(PLAYERS.length);
  });

  it('das Zeitfenster und die Streuung bleiben mit allem Ausbau größer als null', () => {
    const { residualMm, swayMm } = throwParams(grown('nadeloehr', 1, ['precision', 'precision', 'stability', 'stability']));
    expect(residualMm).toBeGreaterThan(1);
    expect(swayMm).toBeGreaterThan(5);
  });
});

describe('Stufen, Übungen und Talente', () => {
  it('Schwellen steigen, frühere Würfe zählen mit', () => {
    for (const levels of [SET_LEVELS, PLAYER_LEVELS, SKILL_LEVELS]) levels.forEach((xp, i) => i > 0 && expect(xp).toBeGreaterThan(levels[i - 1]));
    expect(setLevel(undefined).level).toBe(1);
    expect(setLevel({ ...emptySetStats(), darts: 1e6 })).toMatchObject({ level: MAX_SET_LEVEL, to: null });
    const save = defaultSave();
    save.stats.darts = 500;
    expect(playerLevel(rpgOf(save)).level).toBeGreaterThan(3);
    expect(playerLevel(emptyRpg(1e9)).level).toBe(MAX_LEVEL);
  });

  it('die ersten fünf Übungen am Tag zählen voll, danach die Hälfte, gesperrt wird nie', () => {
    let rpg = emptyRpg();
    const points = Array.from({ length: FULL_PRACTICE + 2 }, () => {
      const result = practise(rpg, 'auge', 2, '2026-12-26');
      rpg = result.rpg;
      return result.points;
    });
    expect(points).toEqual([2, 2, 2, 2, 2, 1, 1]);
    expect(practise(rpg, 'auge', 2, '2026-12-27').points).toBe(2);
    expect(skillLevel(rpg, 'auge')).toBe(3);
    const none = practise(rpg, 'ruhe', 0, '2026-12-27');
    expect(none).toMatchObject({ points: 0, xp: 0, raised: null });
    expect(none.rpg.practice.count).toBe(0);
    expect(skillLevel({ ...rpg, skills: { ...rpg.skills, auge: 1e4 } }, 'auge')).toBe(MAX_SKILL);
  });

  it('von jedem Paar gibt es eine Seite, und Umlernen dreht sie um', () => {
    const rpg = emptyRpg(PLAYER_LEVELS[5]);
    expect([talentPoints(rpg), freePoints(rpg)]).toEqual([2, 2]);
    const one = learn(rpg, 'rabatt');
    expect(learn(one, 'rabatt')).toBe(one);
    expect(canLearn(one, 'spendierhosen')).toBe(false);
    const two = learn(one, 'heimspiel');
    expect([two.talents, freePoints(two)]).toEqual([['rabatt', 'heimspiel'], 0]);
    expect(learn(two, 'tagwerk')).toBe(two);
    expect(canRelearn(two, 'tagwerk')).toBe(false);
    expect(relearn(two, 'spendierhosen').talents).toEqual(['spendierhosen', 'heimspiel']);
    // Auf der höchsten Stufe reicht es für jeden Deckel einmal.
    expect(talentPoints(emptyRpg(1e9))).toBe(PAIRS.length);
    expect(new Set(TALENT_IDS).size).toBe(20);
    for (const id of TALENT_IDS) expect(rpgDe.talents.list[id]).toHaveLength(2);
  });

  it('alte Talente bleiben, und wer beide Seiten hat, bekommt einen Punkt zurück', () => {
    const old = { ...emptyRpg(PLAYER_LEVELS[11]), talents: ['rampensau', 'konfetti', 'turnierkasse', 'heimspiel'] };
    expect([talentPoints(old), freePoints(old)]).toEqual([4, 1]);
    expect(canRelearn(old, 'rampensau')).toBe(false);
  });

  it('der Rabatt gilt beim Kauf und auf dem Preisschild', () => {
    const save = defaultSave();
    const unlock = UNLOCKS.find(({ price, needs }) => price >= 100 && needs === 'kneipe');
    if (!unlock) throw new Error('Nichts zu kaufen');
    save.wallet.coins = unlock.price;
    save.rpg = { ...emptyRpg(), talents: ['rabatt'] };
    expect(priceOf(save, unlock)).toBe(Math.round(unlock.price * 0.9));
    expect(buy(save, unlock.id)?.coins).toBe(unlock.price - Math.round(unlock.price * 0.9));
    expect(dailyCoins(emptyRpg())).toBe(COINS.daily);
  });
});

describe('Spielstand und Match', () => {
  it('alte Stände laden ohne neues Feld, Müll wird einzeln ersetzt', () => {
    const old = defaultSave();
    expect(copy(old)).not.toHaveProperty('rpg');
    expect(parseSave(copy(old))).toEqual(old);
    const save = at(10);
    save.rpg = { ...withGear(save, 'stammgast', { polish: ['speed'], finish: 'anlauf', trait: 'schlussakt', parts: { tip: 'nadelspitze', shaft: null, flight: null }, saved: [{ ...NO_PARTS }, null] }), talents: ['rabatt'], xp: 300 };
    expect(parseSave(copy(save))).toEqual(save);
    expect(parseRpg('kaputt')).toEqual(emptyRpg());
    const mixed = parseRpg({ xp: 50, skills: { auge: 4, ruhe: 'x' }, talents: [7, 'rabatt', 'rabatt'], sets: { a: 3, b: { polish: ['speed', 'nichts'], parts: { tip: 'langschaft', shaft: 'langschaft' } } } });
    expect(mixed).toMatchObject({ xp: 50, skills: { auge: 4, ruhe: 0 }, talents: ['rabatt'], sets: { a: emptyGear(), b: { polish: ['speed'], parts: { tip: null, shaft: 'langschaft' } } } });
  });

  it('ein offenes Match behält seine Werte, kaputte werden abgelehnt', () => {
    const save = full(at(8));
    const gear = ownGear(save);
    expect(isGear(gear)).toBe(true);
    const deps = { engine: engineFor('x01'), planBotDart: () => { throw new Error('kein Bot'); } };
    const state = createMatch(matchConfig(x01Format(301, 'single'), [{ ...humanSeat('Du', 'owner'), gear }], 3), deps);
    expect(parseMatch(copy(state))?.seats[0].gear).toEqual(gear);
    const broken = copy(state);
    (broken.seats[0].gear as { stats: { speed: number } }).stats.speed = 400;
    expect(parseMatch(broken)).toBeNull();
    for (const bad of [null, {}, { ...gear, nerve: 9 }, { ...gear, trait: 'fliegen' }, { ...gear, set: 4 }]) expect(isGear(bad)).toBe(false);
  });

  it('gebucht wird auf das Set vom Beginn, mit Erfahrung und Aufstieg', () => {
    const save = at(1, 'uhrwerk');
    const deps = { engine: engineFor('x01'), planBotDart: () => { throw new Error('kein Bot'); } };
    const state = createMatch(matchConfig(x01Format(501, 'single'), [{ ...humanSeat('Du', 'owner'), gear: ownGear(save) }], 3), deps);
    // Mitten im Match nimmt jemand ein anderes Set in die Hand.
    save.owner.dart.barrelId = 'stammgast';
    let rec = startRecorder(state, { day: '2026-12-26', goalId: null, assist: 'normal' });
    if (!rec) throw new Error('Kein Protokoll');
    const settled = { aim: { x: 0, y: 0 }, settled: { kind: 'stuck', field: fieldById('T20'), score: 60, point: { x: 0, y: 102 } }, flightMs: 200, breakdown: null } as SettledThrow;
    const dart: FlowEffect = { t: 'dartScored', seat: 0, throwId: 1, verdict: { kind: 'ok' }, dart: toScoredDart(settled.settled), settled, couldFinish: false } as unknown as FlowEffect;
    for (let i = 0; i < 18; i += 1) rec = record(rec, dart);
    const booking = bookRecord(save, rec);
    expect(booking.save.setStats?.uhrwerk.darts).toBe(18);
    expect(booking.save.setStats?.stammgast).toBeUndefined();
    expect(booking).toMatchObject({ xp: 18 + RANK_XP[0] + RANK_XP[1], ranks: [{ number: 20, rank: 'bronze' }, { number: 20, rank: 'silber' }], setUp: { set: 'uhrwerk', level: 2 } });
    expect(bookRecord(booking.save, emptied(rec)).xp).toBe(0);
    expect(gearFor(booking.save, 'uhrwerk')).toEqual(emptyGear());
  });

  it('der Probewurf endet nach fünf Darts und kennt alle Treffer', () => {
    const throwAt = (x: number): SettledThrow => ({ aim: { x: 0, y: 0 }, settled: { kind: 'stuck', field: MISS_FIELD, score: 0, point: { x, y: 0 } }, flightMs: 200, breakdown: null });
    let state: PracticeState = practiceMode.init(TEST_FORMAT, 1, 1);
    const over = [1, 2, 3, 4, 5].map((x) => {
      const settled = throwAt(x);
      const result = practiceMode.applyDart(state, 0, toScoredDart(settled.settled), settled);
      state = result.state;
      return result.sessionOver;
    });
    expect(over).toEqual([false, false, false, false, true]);
    expect(state?.hits.map(({ x }) => x)).toEqual([1, 2, 3, 4, 5]);
    expect(PART_KINDS).toHaveLength(3);
  });
});
