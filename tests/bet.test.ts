import { describe, expect, it } from 'vitest';
import { UNLOCKS } from '../src/game/career/career';
import { BETS_PER_DAY, BET_BAND_WINS, BETTORS, answerBet, isBetNear, judgeBet, offerBet, openBet, parseBets, settleBet, type Bet } from '../src/game/extras/bet';
import { createMatch, type FlowEffect, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { fieldById } from '../src/game/rules/board';
import { BET_BAND, isOwned } from '../src/game/rpg/wear';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { betDe } from '../src/ui/texts/bet.de';

const DAY = '2026-12-27';
/** Eigene Aufnahme mit diesem Rest. */
const stand = (rest: number, seed: number, rival = 'kalle'): MatchState => {
  const state = createMatch(matchConfig(x01Format(501, 'double'), [humanSeat('Lena', 'owner'), botSeat('X', rival)], seed), { engine: engineFor('x01'), planBotDart: () => { throw new Error('nie'); } });
  return { ...state, phase: 'aiming', seat: 0, mode: { ...(state.mode as object), rests: [rest, 200] } };
};
const offers = (rest: number, save = defaultSave()): Bet[] => Array.from({ length: 400 }, (_, seed) => offerBet(save, stand(rest, seed), DAY)).filter((bet): bet is Bet => bet !== null);
const bet = (field: string | null, prize: Bet['prize'] = { coins: 40 }): Bet => ({ from: 'heinz', field, rest: 80, prize, match: 'm', unit: 0, visit: 3 });
const dart = (fieldId: string, kind: string): FlowEffect => ({ t: 'dartScored', seat: 0, verdict: { kind }, dart: { fieldId } }) as unknown as FlowEffect;

describe('Checkout-Wette', () => {
  it('kommt nur, wenn man ausmachen kann, und nur manchmal', () => {
    expect(offers(200)).toEqual([]);
    expect(offers(169)).toEqual([]);
    const some = offers(80);
    expect(some.length).toBeGreaterThan(400 * 0.14);
    expect(some.length).toBeLessThan(400 * 0.3);
    expect(offerBet(defaultSave(), stand(80, 5), DAY)).toEqual(offerBet(defaultSave(), stand(80, 5), DAY));
  });

  it('verlangt nur Mögliches, und niemand wettet gegen sich selbst', () => {
    for (const rest of [2, 8, 32, 40, 61, 81, 100, 121, 170])
      for (const { field, from, prize } of offers(rest)) {
        if (field) expect(fieldById(field).score).toBeLessThanOrEqual(rest);
        expect(from).not.toBe('kalle');
        if ('good' in prize) expect(UNLOCKS.find(({ id }) => id === prize.good)!.price).toBeLessThanOrEqual(140);
        else expect(prize.coins).toBeLessThanOrEqual(80);
        expect(betDe.dares[from]).toBeTruthy();
        for (const [moment, lines] of Object.entries(betDe.says)) expect(lines[from]?.length, `${from} ${moment}`).toBeLessThanOrEqual(40);
      }
    expect(offers(121).some(({ prize }) => 'good' in prize)).toBe(true);
    expect(new Set(offers(80).map(({ from }) => from)).size).toBe(BETTORS.length - 1);
  });

  it('höchstens eine je Match und drei am Tag', () => {
    const save = defaultSave();
    const seed = Array.from({ length: 400 }, (_, i) => i).find((i) => offerBet(save, stand(80, i), DAY))!;
    const first = offerBet(save, stand(80, seed), DAY)!;
    expect(offerBet({ ...save, bets: answerBet(save, first, DAY, false) }, stand(80, seed), DAY)).toBeNull();
    const full = { ...save, bets: { day: DAY, n: BETS_PER_DAY, won: 0, last: '' } };
    expect(offerBet(full, stand(80, seed), DAY)).toBeNull();
    expect(offerBet(full, stand(80, seed), '2026-12-28')).not.toBeNull();
  });

  it('entscheidet erst beim Finish oder am Ende der Aufnahme', () => {
    const state = stand(80, 1);
    expect(judgeBet(bet('D16'), dart('D16', 'checkout'), state)).toBe('won');
    expect(judgeBet(bet('D16'), dart('D8', 'checkout'), state)).toBe('lost');
    expect(judgeBet(bet('D16'), dart('D16', 'progress'), state)).toBeNull();
    expect(judgeBet(bet(null), dart('D8', 'checkout'), state)).toBe('won');
    const closed = (seat: number) => ({ t: 'visitClosed', seat, score: 0, bust: true }) as unknown as FlowEffect;
    expect(judgeBet(bet(null), closed(0), state)).toBe('lost');
    expect(judgeBet(bet(null), closed(1), state)).toBeNull();
    expect(judgeBet(bet('D16'), closed(0), state)).toBeNull();
    expect(judgeBet(bet('D16'), { t: 'unitWon', seat: 1 } as unknown as FlowEffect, state)).toBe('lost');
  });

  it('zahlt einmal, Verlieren kostet nichts', () => {
    const save = defaultSave();
    const start = save.wallet.coins;
    save.bets = answerBet(save, bet('D16'), DAY, true);
    expect(openBet(save, 'm')).not.toBeNull();
    expect(openBet(save, 'anderes')).toBeNull();
    expect(settleBet(save, 'won')).toEqual({ coins: 40 });
    expect(settleBet(save, 'won')).toBeNull();
    expect([save.wallet.coins, save.bets.won]).toEqual([start + 40, 1]);
    save.bets = answerBet(save, bet('D16', { good: 'deko:teppich' }), DAY, true);
    expect(settleBet(save, 'won')).toEqual({ good: 'deko:teppich' });
    expect(save.wallet.unlocked).toContain('deko:teppich');
    save.bets = answerBet(save, bet('D16', { good: 'deko:teppich' }), DAY, true);
    expect(settleBet(save, 'won')).toEqual({ coins: 80 });
    const coins = save.wallet.coins;
    save.bets = answerBet(save, bet(null), DAY, true);
    expect(settleBet(save, 'lost')).toBeNull();
    expect(save.wallet.coins).toBe(coins);
  });

  it('das Wettband gibt es nach drei Siegen', () => {
    const at = (won: number) => ({ ...defaultSave(), bets: { day: DAY, n: 1, won, last: '' } });
    expect([isOwned(at(BET_BAND_WINS - 1), 'band', BET_BAND), isOwned(at(BET_BAND_WINS), 'band', BET_BAND)]).toEqual([false, true]);
  });

  it('übersteht Speichern und lässt Unsinn weg', () => {
    const bets = answerBet(defaultSave(), bet('D16', { good: 'deko:teppich' }), DAY, true);
    expect(parseSave({ ...defaultSave(), bets })?.bets).toEqual(bets);
    expect(parseBets({ day: 5, n: -3, won: 'x', open: { from: 'niemand' } })).toEqual({ day: '', n: 0, won: 0, last: '' });
    expect(parseBets({ open: { ...bet('D16', { good: 'set:kronjuwel' }), prize: { coins: 1e9 } } }).open?.prize).toEqual({ coins: 80 });
  });
});

describe('Wette am Rand der Scheibe', () => {
  it('meldet sich genau dann, wenn dieser Dart sie gewinnen kann', () => {
    expect(isBetNear(bet('D16'), stand(32, 1))).toBe(true);
    expect(isBetNear(bet('D16'), stand(48, 1))).toBe(false);
    expect(isBetNear(bet('D25'), stand(50, 1))).toBe(true);
    expect(isBetNear(bet(null), stand(40, 1))).toBe(true);
    expect(isBetNear(bet(null), stand(80, 1))).toBe(false);
    expect(isBetNear(bet('D16'), { ...stand(32, 1), seat: 1 })).toBe(false);
  });

  it('zeigt auf dem Schild Doppel, Bull oder Rest', () => {
    expect([bet('D16'), bet('D25'), bet(null)].map(betDe.goal)).toEqual(['D16', 'Bull', '80']);
  });
});
