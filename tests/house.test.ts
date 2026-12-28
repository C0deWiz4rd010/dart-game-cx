import { describe, expect, it } from 'vitest';
import { bookById, matchCoins, openMatches } from '../src/game/career/career';
import { HOUSE_IDS, houseCoins, houseOf, houseShare, onHouse, parseHouse, takesHouse, toggled, withHouse } from '../src/game/career/house';
import { pressureFor } from '../src/game/career/stage';
import { firstPulse, feltBy } from '../src/game/flow/pressure';
import { bestKey, botSeat, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { aimRule, x01Mode, type X01State } from '../src/game/flow/modes/x01Mode';
import type { MatchState } from '../src/game/flow/matchFlow';
import { fieldById } from '../src/game/rules/board';
import { bestRoute, canFinish, isOddField, openings, setupTarget } from '../src/game/rules/checkout';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import type { ScoredDart } from '../src/game/rules/x01';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';

// Wohin genau der Dart flog, ist X01 egal.
const nowhere = {} as SettledThrow;
const dart = (id: string): ScoredDart => ({ fieldId: id, points: fieldById(id).score, isDouble: fieldById(id).isDouble, bounced: false });

describe('Hausregeln', () => {
  it('nur Ungerade: Gerade Zahlen zählen für den Spieler nicht, für den Gegner schon', () => {
    const format = withHouse(x01Format(301, 'double'), ['odd'], 0);
    const start = x01Mode.init(format, 2, 0) as X01State;
    const even = x01Mode.applyDart(start, 0, dart('T20'), nowhere);
    expect(even).toMatchObject({ verdict: { kind: 'miss' }, points: 0, visitOver: false });
    expect(even.state.rests).toEqual([301, 301]);
    expect(x01Mode.applyDart(start, 0, dart('T19'), nowhere).state.rests).toEqual([244, 301]);
    expect(x01Mode.applyDart(start, 0, dart('D25'), nowhere).state.rests).toEqual([251, 301]);
    expect(x01Mode.applyDart(x01Mode.beginVisit(start, 1), 1, dart('T20'), nowhere).state.rests).toEqual([301, 241]);
    // Auch drei Fehlversuche beenden die Aufnahme, und Gerade überwerfen nie.
    const low: X01State = { ...start, rests: [10, 301], visit: { startRest: 10, rest: 10, darts: [dart('S20'), dart('S20')] } };
    expect(x01Mode.applyDart(low, 0, dart('T20'), nowhere)).toMatchObject({ verdict: { kind: 'miss' }, visitOver: true });
  });

  it('jeder Weg zum Ausmachen führt nur über ungerade Zahlen, und jeder Rest bleibt lösbar', () => {
    for (const out of ['single', 'double', 'master'] as const) {
      for (let rest = 2; rest <= 40; rest += 1) {
        const route = bestRoute(rest, 3, `odd:${out}`);
        expect(route, `${out} ${rest}`).not.toBeNull();
        expect(route?.darts.every(isOddField)).toBe(true);
        expect(openings(rest, 3, `odd:${out}`).every(isOddField)).toBe(true);
        const setup = setupTarget(rest, `odd:${out}`);
        expect(setup === null || isOddField(setup)).toBe(true);
      }
    }
    expect(canFinish(40, 1, 'double')).toBe(true);
    expect(canFinish(40, 1, 'odd:double')).toBe(false);
    expect(aimRule({ cfg: { start: 301, out: 'double' }, rests: [], visit: { startRest: 0, rest: 0, darts: [] }, odd: 0 }, 1)).toBe('double');
  });

  it('die schwache Hand macht alles schwerer, aber nur dem Spieler', () => {
    const { house } = withHouse(x01Format(301, 'double'), ['hand'], 0);
    const tweak = { sway: 1, residual: 1, window: 1 };
    const own = onHouse(tweak, { house }, 0);
    expect(own.sway).toBeGreaterThan(1.2);
    expect(own.residual).toBeGreaterThan(1);
    expect(own.window).toBeLessThan(1);
    expect(onHouse(tweak, { house }, 1)).toBe(tweak);
  });

  it('doppelter Druck ist doppelt so stark, auch in der Kneipe spürbar und nie über dem Anschlag', () => {
    const save = defaultSave();
    const seats = [humanSeat('Mara', 'owner'), botSeat('Heinz', 'heinz')];
    const match = openMatches(save.career)[0];
    const felt = (rules: ('puls')[], swing: number): number => {
      const plain = withHouse(match.format, rules, 0);
      const format = { ...plain, pressure: pressureFor(save, match, plain, seats) };
      const cfg = matchConfig(format, seats, 5);
      const pulse = firstPulse(cfg);
      return feltBy({ ...cfg, mode: x01Mode.init(format, 2, 0), unitsWon: [0, 0], unitsToWin: 9, pulse: pulse && { ...pulse, swing: [swing, 0] } } as unknown as MatchState, 0, 'normal');
    };
    expect(felt([], 0)).toBe(0);
    expect(felt(['puls'], 0)).toBeGreaterThan(0.15);
    expect(felt(['puls'], 20)).toBeGreaterThan(1.9 * felt([], 20));
    expect(felt(['puls'], 50)).toBeLessThanOrEqual(1);
    save.settings.pressure = false;
    save.house = ['puls', 'hand'];
    expect(houseOf(save)).toEqual(['hand']);
  });

  it('bezahlt wird nur der Sieg, und zwar der Aufschlag auf den Matchlohn', () => {
    const save = defaultSave();
    const match = openMatches(save.career)[0];
    const plain = bookById(save, match.id, [2, 0], '2026-12-28');
    const hard = bookById(save, match.id, [2, 0], '2026-12-28', ['hand', 'odd', 'puls']);
    const extra = houseCoins(HOUSE_IDS, matchCoins(save, match));
    expect(houseShare(HOUSE_IDS)).toBeCloseTo(0.75);
    expect(extra).toBeGreaterThan(0);
    expect(hard).toMatchObject({ house: extra, coins: (plain?.coins ?? 0) + extra });
    expect(hard?.save.wallet.coins).toBe((plain?.save.wallet.coins ?? 0) + extra);
    expect(bookById(save, match.id, [0, 2], '2026-12-28', ['hand'])?.coins).toBe(bookById(save, match.id, [0, 2], '2026-12-28')?.coins);
  });

  it('gilt nicht in der Geschichte und auf Karten, und solche Legs sind kein Bestwert', () => {
    const format = x01Format(301, 'double');
    expect(['ladder', 'cup', 'season', 'feud', 'tale', 'card'].map((kind) => takesHouse({ kind, format }))).toEqual([true, true, true, true, false, false]);
    expect(bestKey(withHouse(format, ['odd'], 0))).toBeNull();
    expect(bestKey(withHouse(format, ['hand'], 0))).toBe('x01:301:double');
  });

  it('merkt sich die Wahl im Spielstand', () => {
    expect(toggled(['odd'], 'hand')).toEqual(['hand', 'odd']);
    expect(toggled(['hand', 'odd'], 'hand')).toEqual(['odd']);
    expect(parseHouse(['puls', 'x', 'puls', 3])).toEqual(['puls']);
    expect(parseHouse('hand')).toEqual([]);
    expect((parseSave({ ...JSON.parse(JSON.stringify(defaultSave())), house: ['odd', 'unsinn'] }) as SaveV2).house).toEqual(['odd']);
  });
});
