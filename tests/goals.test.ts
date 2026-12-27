import { describe, expect, it } from 'vitest';
import { GOAL_PAY, SMALL_GOALS, WEEK_ROWS, bookGoals, countGoals, goalOf, goalsFor, isReached, parseGoals, stamps, startGoals, type GoalRun, type GoalState } from '../src/game/extras/goals';
import { createMatch, type FlowEffect, type MatchState } from '../src/game/flow/matchFlow';
import { CRICKET_FORMAT, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { DAILY_GOALS } from '../src/game/career/dailyGoal';
import { hasDoodle } from '../src/ui/chalk';
import { fieldById } from '../src/game/rules/board';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { goalsDe } from '../src/ui/texts/goals.de';

const table = (format: MatchFormat = x01Format(501, 'double'), rival = 'kalle'): MatchState =>
  createMatch(matchConfig(format, [humanSeat('Lena', 'owner'), botSeat('X', rival)], 7), { engine: engineFor(format.mode), planBotDart: () => { throw new Error('nie'); } });
const dart = (fieldId: string, kind = 'progress', seat = 0): FlowEffect => ({ t: 'dartScored', seat, verdict: { kind }, dart: { fieldId, points: fieldById(fieldId).score, isDouble: fieldById(fieldId).isDouble, bounced: false } }) as unknown as FlowEffect;
const visit = (ids: string[], bust = false): FlowEffect[] => [...ids.map((id) => dart(id)), { t: 'visitClosed', seat: 0, score: ids.reduce((sum, id) => sum + fieldById(id).score, 0), bust }];
const won: FlowEffect = { t: 'matchWon', seat: 0 } as unknown as FlowEffect;
const over: FlowEffect = { t: 'phase', phase: 'result' };

/** Spielstand, auf dem genau diese Ziele stehen. */
const withGoals = (today: string[], card: string[] = WEEK_ROWS.map(([goal]) => goal.id)): SaveV2 => ({ ...defaultSave(), goals: { day: '2026-12-28', week: '2026-W53', today: today.map((id) => ({ id, n: 0 })), card: card.map((id) => ({ id, n: 0 })), full: 0 } });
const feed = (save: SaveV2, effects: FlowEffect[], state = table()) => {
  let run = startGoals(state) as GoalRun;
  return effects.flatMap((effect) => {
    const news = bookGoals(save, run, effect, state);
    run = countGoals(save, run, effect, state).run;
    return news;
  });
};
const n = (save: SaveV2, id: string): number => [...save.goals!.today, ...save.goals!.card].find((entry) => entry.id === id)!.n;

describe('Tagestafel und Stempelkarte', () => {
  it('gibt zwei kleine Tagesziele, die sich am nächsten Tag nicht wiederholen', () => {
    let before: string[] = [];
    for (let i = 0; i < 400; i++) {
      const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      const ids = goalsFor(undefined, day).today.map(({ id }) => id);
      expect(new Set([...ids, ...before]).size).toBe(ids.length + before.length);
      before = ids;
    }
  });

  it('behält die Karte die ganze Woche, der Tag wechselt darunter', () => {
    const monday = goalsFor(undefined, '2026-12-28');
    monday.card[0].n = 3;
    const sunday = goalsFor(monday, '2027-01-03');
    expect(sunday.card).toBe(monday.card);
    expect(sunday.today).not.toEqual(monday.today);
    const next = goalsFor({ ...sunday, full: 2 }, '2027-01-04');
    expect([next.card.every((entry) => entry.n === 0), next.full]).toEqual([true, 2]);
    expect(goalsFor(monday, '2026-12-28')).toBe(monday);
    expect(monday.card.map(({ id }, i) => WEEK_ROWS[i].some((goal) => goal.id === id))).toEqual([true, true, true, true, true]);
  });

  it('jedes Ziel hat einen Text und ein erreichbares Maß', () => {
    for (const { id, target } of [...SMALL_GOALS, ...WEEK_ROWS.flat()]) {
      expect(goalsDe.names[id], id).toBeTruthy();
      expect(target).toBeGreaterThan(0);
    }
  });

  it.each([
    ['bett', ['T20', 'S20', 'D20'], ['T20', 'S20', 'S5']],
    ['strasse', ['S7', 'D5', 'T6'], ['S5', 'S6', 'S8']],
    ['schnapszahl', ['S20', 'S20', 'S15'], ['S20', 'S20', 'S16']],
    ['fruehstueck', ['S20', 'S5', 'S1'], ['S20', 'S5', 'S2']]
  ])('%s zählt nur, was gemeint ist', (id, good, bad) => {
    const save = withGoals([id, 'partien']);
    expect(feed(save, visit(bad))).toEqual([]);
    expect(feed(save, visit(good, true))).toEqual([]);
    expect(feed(save, visit(good))).toEqual([{ kind: 'day', id, coins: GOAL_PAY.day.coins }]);
    expect(feed(save, visit(good))).toEqual([]);
    expect([save.wallet.coins - defaultSave().wallet.coins, save.rpg?.xp]).toEqual([GOAL_PAY.day.coins, GOAL_PAY.day.xp]);
  });

  it('der Gegner bringt nichts, und in Cricket zählen keine Punktziele', () => {
    const save = withGoals(['neunzehn', 'fruehstueck']);
    feed(save, [dart('S19', 'progress', 1), dart('S19')]);
    expect(n(save, 'neunzehn')).toBe(1);
    feed(save, visit(['S20', 'S5', 'S1']), table(CRICKET_FORMAT));
    expect(n(save, 'fruehstueck')).toBe(0);
  });

  it('verschiedene Zahlen, Gegner und Modi zählen je einmal', () => {
    const save = withGoals(['partien', 'automat'], ['w-triples', 'w-finish', 'w-rivalen', 'w-runde', 'w-tage']);
    feed(save, [dart('S1'), dart('T1'), dart('D25'), dart('S2')]);
    expect([n(save, 'w-runde'), n(save, 'w-triples')]).toEqual([2, 1]);
    feed(save, [won, over]);
    feed(save, [won, over]);
    feed(save, [won, over], table(undefined, 'mia'));
    expect([n(save, 'w-rivalen'), n(save, 'w-tage'), n(save, 'partien'), n(save, 'automat')]).toEqual([2, 1, 3, 0]);
  });

  it('die Tafel zählt das große Tagesziel mit, aber nur einmal', () => {
    const save = withGoals(['neunzehn', 'partien'], ['w-triples', 'w-finish', 'w-siege', 'w-modi', 'w-tafel']);
    save.daily = { day: '2026-12-28', goalId: 'triples', progress: 8, done: true };
    feed(save, [over, over, over]);
    expect(n(save, 'w-tafel')).toBe(2);
  });

  it('die volle Karte schenkt einmal Ware, sonst Münzen', () => {
    const almost = (): SaveV2 => {
      const save = withGoals(['neunzehn', 'partien']);
      save.goals!.card.forEach((entry) => void (entry.n = goalOf(entry.id)!.target));
      save.goals!.card[0].n -= 1;
      return save;
    };
    const save = almost();
    expect(stamps(save.goals!)).toBe(4);
    const news = feed(save, [dart('T20')]);
    expect(news.map(({ kind }) => kind)).toEqual(['week', 'card']);
    const card = news[1];
    if (card.kind !== 'card' || !('good' in card.gift)) throw new Error('kein Geschenk');
    expect(save.wallet.unlocked).toContain(card.gift.good);
    expect(save.goals!.full).toBe(1);
    expect(feed(save, [dart('T20')])).toEqual([]);
  });

  it('übersteht Speichern, Kaputtes beginnt neu', () => {
    const goals: GoalState = goalsFor(undefined, '2026-12-28');
    goals.today[0].n = 1;
    expect(parseSave({ ...defaultSave(), goals })?.goals).toEqual(goals);
    expect(parseGoals({ ...goals, today: [{ id: 'quatsch', n: 1 }], card: 'x', full: 3 })).toMatchObject({ full: 3, day: '2026-12-28', week: '2026-W53' });
    expect(parseGoals({ day: 'gestern' })).toBeUndefined();
    expect(isReached({ id: 'gibtsnicht', n: 1e9 })).toBe(false);
  });
});

describe('Kalles Tafel', () => {
  it('jedes Ziel hat eine Zeichnung, einen Namen und eine Aufgabe', () => {
    const ids = [...DAILY_GOALS, ...SMALL_GOALS].map(({ id }) => id);
    for (const id of [...ids, ...WEEK_ROWS.flat().map((goal) => goal.id)]) expect(hasDoodle(id), id).toBe(true);
    const nicks = ids.map((id) => goalsDe.nick(id));
    expect(new Set(nicks).size).toBe(ids.length);
    for (const { id } of SMALL_GOALS) {
      expect(goalsDe.nick(id).length, id).toBeLessThanOrEqual(24);
      expect(goalsDe.task(id), id).not.toContain(goalsDe.nick(id));
      expect(goalsDe.task(id)[0], id).toBe(goalsDe.task(id)[0].toUpperCase());
    }
  });

  it('Kalle sagt am selben Tag dasselbe und lobt erst, wenn alles steht', () => {
    expect(goalsDe.say('2026-12-27', 0, 3)).toBe(goalsDe.say('2026-12-27', 0, 3));
    const said = (done: number) => new Set(Array.from({ length: 28 }, (_, i) => goalsDe.say(`2027-02-${String(i + 1).padStart(2, '0')}`, done, 3)));
    expect(said(0).size).toBeGreaterThan(4);
    expect([...said(3)].some((text) => said(0).has(text) || said(1).has(text))).toBe(false);
  });
});
