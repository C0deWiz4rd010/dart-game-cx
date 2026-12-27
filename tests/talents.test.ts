import { describe, expect, it } from 'vitest';
import { matchCoins, openMatches, payRelearn, pubRound } from '../src/game/career/career';
import type { MatchNote } from '../src/game/career/chronicle';
import { canSwapGoal, dailyFor, swapGoal } from '../src/game/career/dailyGoal';
import { accept, canSwapErrand, isFull, offerOf, parseErrands, swapErrand } from '../src/game/extras/errands';
import { applauseFor, sighsAt } from '../src/game/flow/applause';
import { bigKind } from '../src/game/flow/bigThrow';
import { emptyRpg } from '../src/game/rpg/state';
import { defaultSave, type SaveV2 } from '../src/game/save/schema';

const DAY = '2026-12-27';
const withTalents = (...talents: string[]): SaveV2 => ({ ...defaultSave(), rpg: { ...emptyRpg(1e4), talents }, wallet: { coins: 500, unlocked: [] } });
const note = (vs: string, won: boolean): MatchNote => ({ day: DAY, mode: 'x01', vs, won });
const book = (save: SaveV2, ...matches: MatchNote[]): SaveV2 => ({ ...save, chronicle: { matches, weeks: [], marks: [] } });

describe('Talente wirken', () => {
  it('Revanche zahlt nur nach einer Niederlage gegen dieselbe Figur', () => {
    const save = withTalents('revanche');
    const [match] = openMatches(save.career);
    const id = match.opponent.id;
    const plain = matchCoins(save, match);
    expect(matchCoins(book(save, note(id, false), note('rex', true)), match)).toBe(Math.round(plain * 1.5));
    expect(matchCoins(book(save, note(id, false), note(id, true)), match)).toBe(plain);
    expect(matchCoins(book(withTalents(), note(id, false)), match)).toBe(plain);
  });

  it('ein Lauf zählt ab dem dritten Sieg in Folge', () => {
    const save = withTalents('lauf');
    const [match] = openMatches(save.career);
    const plain = matchCoins(save, match);
    expect(matchCoins(book(save, note('rex', true)), match)).toBe(plain);
    expect(matchCoins(book(save, note('rex', false), note('rex', true), note('mia', true)), match)).toBe(plain + 15);
    expect(matchCoins(book(save, note('rex', true), note('mia', false)), match)).toBe(plain);
  });

  it('Umlernen kostet genau eine Lokalrunde', () => {
    const save = withTalents('rabatt');
    const { price } = pubRound(save, DAY);
    const next = payRelearn(save, 'spendierhosen', DAY);
    expect([next.wallet.coins, next.rpg?.talents]).toEqual([500 - price, ['spendierhosen']]);
    expect(next.rpg?.round?.count).toBe(1);
    const poor = { ...save, wallet: { coins: price - 1, unlocked: [] } };
    expect(payRelearn(poor, 'spendierhosen', DAY)).toBe(poor);
    expect(payRelearn(save, 'heimspiel', DAY)).toBe(save);
  });

  it('Spendierhosen halbieren nur die erste Runde des Tages', () => {
    const save = withTalents('spendierhosen');
    expect(pubRound(save, DAY).price).toBe(50);
    expect(pubRound({ ...save, rpg: { ...save.rpg!, round: { day: DAY, count: 1 } } }, DAY).price).toBe(150);
  });

  it('das Auftragsbuch fasst vier, auch nach dem Laden', () => {
    let save = withTalents('auftragsbuch');
    for (const who of ['heinz', 'mia', 'kalle']) save = { ...save, errands: accept(save, who) };
    expect(isFull(save)).toBe(false);
    save = { ...save, errands: accept(save, 'bruno') };
    expect(isFull(save)).toBe(true);
    expect(parseErrands(save.errands).open).toHaveLength(4);
  });

  it('getauscht wird einmal am Tag, beim selben Gast', () => {
    let save = withTalents('umtausch');
    save = { ...save, errands: accept(save, 'mia') };
    const first = offerOf(save, 'mia')!.errand;
    save = { ...save, errands: swapErrand(save, first.id, DAY) };
    const second = offerOf(save, 'mia')!;
    expect(second.errand.id).not.toBe(first.id);
    expect([second.errand.from, second.n]).toEqual(['mia', 0]);
    expect(canSwapErrand(save, DAY)).toBe(false);
    expect(canSwapErrand({ ...save, errands: parseErrands(save.errands) }, DAY)).toBe(false);
    expect(canSwapErrand(save, '2026-12-28')).toBe(true);
  });

  it('ein neues Tagesziel gibt es einmal, und nur solange das alte offen ist', () => {
    const daily = { ...dailyFor(null, DAY), progress: 1 };
    const next = swapGoal(daily);
    expect(next.goalId).not.toBe(daily.goalId);
    expect(next.progress).toBe(0);
    expect([canSwapGoal(daily, DAY), canSwapGoal(next, DAY), canSwapGoal({ ...daily, done: true }, DAY)]).toEqual([true, false, false]);
    expect(dailyFor(next, DAY)).toBe(next);
  });

  it('das Publikum richtet sich nach dem Talent', () => {
    const rpg = (...talents: string[]) => ({ ...emptyRpg(), talents });
    expect(applauseFor(85, true, false, rpg())).toBe(0);
    expect(applauseFor(85, true, false, rpg('heimspiel'))).toBeGreaterThan(0);
    expect(applauseFor(120, true, true, rpg('auswaertsspiel'))).toBe(0);
    expect(applauseFor(60, false, false, rpg('auswaertsspiel'))).toBeGreaterThan(0);
    expect(applauseFor(140, true, false, rpg('rampensau'))).toBe(1);
    expect(applauseFor(180, true, true, rpg('rampensau'))).toBe(0);
  });

  it('das Publikum seufzt nur um den, zu dem es hält', () => {
    const rpg = (...talents: string[]) => ({ ...emptyRpg(), talents });
    const bust = { bust: true, won: false };
    const missed = { bust: false, won: false };
    expect(sighsAt(bust, 0, true, rpg())).toBe(true);
    expect(sighsAt(missed, 0, true, rpg())).toBe(false);
    expect(sighsAt(missed, 0.6, true, rpg())).toBe(true);
    expect(sighsAt({ bust: false, won: true }, 1, true, rpg())).toBe(false);
    expect(sighsAt(bust, 1, false, rpg())).toBe(false);
    expect(sighsAt(bust, 1, true, rpg('auswaertsspiel'))).toBe(false);
    expect(sighsAt(bust, 1, false, rpg('auswaertsspiel'))).toBe(true);
  });

  it('die Zeitlupe zeigt auch 140er', () => {
    const state = { seats: [{ profile: 'owner' }, {}], seat: 0, stuck: [{}, {}, {}], winner: null, phase: 'visitEnd', format: { mode: 'x01' }, outcome: null, playoff: null, visitDarts: [{ points: 60 }, { points: 60 }, { points: 20 }] } as never;
    expect(bigKind(state)).toBeNull();
    expect(bigKind(state, true)).toBe('highFinish');
  });
});
