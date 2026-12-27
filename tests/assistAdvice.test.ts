import { describe, expect, it } from 'vitest';
import { cardCoins, matchCoins, openMatches, payFactor, payRound, pubRound } from '../src/game/career/career';
import { cardOpponent } from '../src/game/album/rivals';
import { createMatch, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { PLAYER_LEVELS, fullDrillsLeft, practise, rpgOf } from '../src/game/rpg/player';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { adviseAssist, endOf, offered, type AssistRun, type MatchEnd } from '../src/game/throw/assistAdvice';
import type { AssistId } from '../src/game/throw/assist';

const DAY = '2026-12-27';

describe('Wurfhilfe, die mitwächst', () => {
  const play = (assist: AssistId, ends: MatchEnd[], run?: AssistRun): { offers: (AssistId | null)[]; run?: AssistRun } => {
    const offers = ends.map((end) => {
      const step = adviseAssist(run, assist, end);
      run = step.offer ? offered(step.run, step.offer) : step.run;
      return step.offer;
    });
    return { offers, run };
  };

  it('bietet Normal nach drei klaren Siegen an, und nur einmal', () => {
    const first = play('locker', ['clear', 'clear', 'clear']);
    expect(first.offers).toEqual([null, null, 'normal']);
    expect(play('locker', ['clear', 'clear', 'clear', 'clear'], first.run).offers).toEqual([null, null, null, null]);
    expect(play('locker', ['clear', 'close', 'clear', 'clear', 'lost', 'clear', 'clear']).offers.every((offer) => offer === null)).toBe(true);
  });

  it('bietet nach drei Niederlagen die nächste leichtere Stufe an', () => {
    expect(play('profi', ['lost', 'lost', 'lost']).offers[2]).toBe('normal');
    expect(play('normal', ['lost', 'lost', 'lost']).offers[2]).toBe('locker');
    for (const assist of ['locker', 'ruhig'] as const) expect(play(assist, ['lost', 'lost', 'lost', 'lost']).offers).toEqual([null, null, null, null]);
  });

  it('bietet es noch einmal an, wenn die Karte nie zu sehen war', () => {
    const { run } = play('locker', ['clear', 'clear']);
    const missed = adviseAssist(run, 'locker', 'clear');
    expect(missed.offer).toBe('normal');
    expect(adviseAssist(missed.run, 'locker', 'clear').offer).toBe('normal');
  });

  it('beginnt nach einem Wechsel der Hilfe von vorn', () => {
    const { run } = play('normal', ['lost', 'lost']);
    expect(adviseAssist(run, 'profi', 'lost').offer).toBeNull();
  });

  it('zählt nur Matches zu zweit gegen einen Computergegner', () => {
    const state = (seats: Parameters<typeof matchConfig>[1], change: Partial<MatchState>): MatchState => ({ ...createMatch(matchConfig(x01Format(301, 'single'), seats, 1), { engine: engineFor('x01'), planBotDart: () => { throw new Error('unbenutzt'); } }), ...change });
    const [me, bot] = [humanSeat('Du', 'owner'), botSeat('Kalle', 'kalle')];
    const stats = (own: number, other: number): MatchState['stats'] => [own, other].map((points) => ({ darts: 9, points, busts: 0, bounces: 0, visits: 3 }));
    expect(endOf(state([me, bot], { winner: 0, unitsWon: [1, 0], stats: stats(200, 100) }))).toBe('clear');
    expect(endOf(state([me, bot], { winner: 0, unitsWon: [1, 0], stats: stats(110, 100) }))).toBe('close');
    expect(endOf(state([me, bot], { winner: 0, unitsWon: [2, 1], stats: stats(200, 100) }))).toBe('close');
    expect(endOf(state([me, bot], { winner: 1, unitsWon: [0, 1], stats: stats(100, 110) }))).toBe('lost');
    expect(endOf(state([me, humanSeat('Gast', 'guest')], { winner: 0, unitsWon: [1, 0] }))).toBeNull();
    expect(endOf(state([me, bot, bot], { winner: 0, unitsWon: [1, 0, 0] }))).toBeNull();
    expect(endOf(state([me], { winner: 0, unitsWon: [1] }))).toBeNull();
  });

  it('steht im Spielstand und übersteht Unsinn', () => {
    const save = { ...defaultSave(), assistRun: { assist: 'normal', streak: -2, offered: ['normal'] } };
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.assistRun).toEqual(save.assistRun);
    expect(parseSave({ ...defaultSave(), assistRun: { assist: 7, streak: 'x', offered: ['quatsch', 'locker'] } })?.assistRun).toEqual({ assist: 'locker', streak: 0, offered: ['locker'] });
    expect(parseSave(defaultSave())).not.toHaveProperty('assistRun');
  });
});

describe('Lohn', () => {
  const owner = (assist: AssistId): SaveV2 => ({ ...defaultSave(), owner: { ...defaultSave().owner, assist } });

  it('zahlt mit weniger Wurfhilfe mehr', () => {
    const coins = (assist: AssistId): number => matchCoins(owner(assist), openMatches(owner(assist).career)[0]);
    expect([coins('locker'), coins('normal'), coins('profi'), coins('ruhig')]).toEqual([38, 44, 49, 38]);
  });

  it('zahlt für oft Geschlagene weniger, im Turnier und bei neuen Gegnern voll', () => {
    const save = defaultSave();
    const factor = (heinz: number): number => {
      const career = { ...save.career, beaten: { heinz } };
      return payFactor(career, openMatches(career).find(({ opponent }) => opponent.id === 'heinz')!);
    };
    expect([0, 2, 3, 5, 6, 60].map(factor)).toEqual([1, 1, 2 / 3, 2 / 3, 1 / 3, 1 / 3]);
    const [match] = openMatches(save.career);
    expect(payFactor({ ...save.career, beaten: { heinz: 60 } }, { ...match, kind: 'cup' })).toBe(1);
    const card = (stages: [number, number, number], rematches: number): number => cardCoins({ ...save, album: { rivals: { mia: { met: 9, won: 9, lost: 0, high: 0, own: 0, stages, rematches } } } } as SaveV2, 'mia', 1);
    const full = 10 + cardOpponent('mia', 1).strength;
    expect([card([0, 0, 0], 0), card([9, 0, 0], 0), card([9, 0, 0], 9)]).toEqual([2 * full, full, Math.round(full / 3)]);
  });

  it('macht die Lokalrunde am selben Tag teurer', () => {
    let save: SaveV2 = { ...defaultSave(), wallet: { coins: 400, unlocked: [] } };
    save = payRound(payRound(save, DAY), DAY);
    expect(save.wallet.coins).toBe(150);
    expect(rpgOf(save).xp).toBe(80);
    expect(pubRound(save, DAY).price).toBe(200);
    expect(payRound(save, DAY)).toBe(save);
    expect(pubRound(save, '2026-12-28').price).toBe(100);
  });

  it('gibt auf der höchsten Stufe volle Übungen statt Erfahrung', () => {
    const top = PLAYER_LEVELS[PLAYER_LEVELS.length - 1];
    let rpg = { ...rpgOf(defaultSave()), xp: top };
    for (let n = 0; n < 5; n += 1) ({ rpg } = practise(rpg, 'auge', 3, DAY));
    expect(fullDrillsLeft(rpg, DAY)).toBe(0);
    const save = payRound({ ...defaultSave(), rpg, wallet: { coins: 100, unlocked: [] } }, DAY);
    expect(save.rpg?.xp).toBe(rpg.xp);
    expect(fullDrillsLeft(save.rpg!, DAY)).toBe(5);
    expect(practise(save.rpg!, 'auge', 2, DAY).points).toBe(2);
    expect(fullDrillsLeft(save.rpg!, '2026-12-28')).toBe(5);
    // Auch wer schon viele halbe Übungen hinter sich hat, bekommt fünf ganze.
    for (let n = 0; n < 6; n += 1) ({ rpg } = practise(rpg, 'auge', 3, DAY));
    const late = payRound({ ...save, rpg, wallet: { coins: 300, unlocked: [] } }, DAY);
    expect(fullDrillsLeft(late.rpg!, DAY)).toBe(5);
    expect(fullDrillsLeft(payRound(late, DAY).rpg!, DAY)).toBe(10);
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.rpg).toEqual(save.rpg);
  });
});
