import { describe, expect, it } from 'vitest';
import { PRIZES, redeem } from '../src/game/arcade/prizes';
import { arcadeOf } from '../src/game/arcade/purse';
import { RIVALS, rivalById } from '../src/game/ai/roster';
import { hasMedal, newMedals } from '../src/game/album/medals';
import {
  UNLOCKS, bookMatch, bookRecord, buy, canStartCrown, canStartCup, careerConfig, isUnlocked, openMatches, startCup, withDaily, type CareerMatch
} from '../src/game/career/career';
import { PLAYER, createCrown, createCup, cupPairs, nextPlayerMatch, resolveRound } from '../src/game/career/cup';
import { DAILY_GOALS, addProgress, dailyFor, goalById, goalForDay } from '../src/game/career/dailyGoal';
import { CUP_GUESTS, TOUR, cupOpponentAt, opponentAt } from '../src/game/career/ladder';
import { startRecorder } from '../src/game/career/stats';
import { CHAPTERS } from '../src/game/tale/chapters';
import { DART_SETS } from '../src/game/darts/catalogue';
import { createMatch, reduce, type Seat } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { aimPoint, fieldById } from '../src/game/rules/board';
import { isMissed } from '../src/game/rules/x01';
import { planBotDart } from '../src/game/ai/botPlanner';
import { COINS, cupCoins, venueOf } from '../src/game/career/career';
import { defaultSave, parseSave, type CareerState, type SaveV2 } from '../src/game/save/schema';
import { careerDe } from '../src/ui/texts/career.de';
import { mulberry } from './helpers';

const DAY = '2026-12-24';
const LENA = humanSeat('Lena', 'owner');
const strengthOf = (id: string): number => opponentAt(id, 0).strength;
const find = (save: SaveV2, id: string): CareerMatch => {
  const match = openMatches(save.career).find((entry) => entry.opponent.id === id);
  if (!match) throw new Error(`${id} ist nicht offen`);
  return match;
};
const win = (save: SaveV2, id: string): SaveV2 => bookMatch(save, find(save, id), [find(save, id).format.legsToWin, 0], DAY).save;
const beat = (save: SaveV2, ...ids: string[]): SaveV2 => ids.reduce(win, save);
const cityPlayer = (): SaveV2 => beat(defaultSave(), 'heinz', 'mia', 'kalle', 'bruno', 'selma');
const winCup = (save: SaveV2): SaveV2 => {
  let next: SaveV2 = { ...save, career: startCup(save.career) };
  while (next.career.cup?.status === 'running') next = bookMatch(next, openMatches(next.career)[0], [2, 1], DAY).save;
  return next;
};

describe('Tagesziel in jedem Modus', () => {
  it('ein Triple zählt auch dort, wo es keine Punkte gibt', () => {
    const goal = goalById('triples');
    const own = 0 as Seat;
    const modes = ['x01', 'territory', 'tictac', 'memory', 'split', 'killer', 'cricket'] as const;
    for (const mode of modes) {
      const deps = { engine: engineFor(mode), planBotDart };
      const format = mode === 'x01' ? x01Format(501, 'double') : arcadeModeFormat(mode as never);
      let state = createMatch(matchConfig(format, [LENA, humanSeat('Gast', 'guest')], 5), deps);
      state = reduce(state, { t: 'continue', phase: 'intro' }, deps).state;
      if (state.phase === 'handover') state = reduce(state, { t: 'continue', phase: 'handover' }, deps).state;
      const settled = { kind: 'stuck' as const, field: fieldById('T7'), score: 21, point: aimPoint('T7') };
      state = reduce(state, { t: 'holdStart' }, deps).state;
      state = reduce(state, { t: 'release', settled: { aim: aimPoint('T7'), settled, flightMs: 300, breakdown: null } }, deps).state;
      const step = reduce(state, { t: 'landed', throwId: state.throwId }, deps);
      const scored = step.effects.find((effect) => effect.t === 'dartScored');
      expect(scored, mode).toBeDefined();
      if (scored?.t === 'dartScored') expect(goal?.count({ ...scored, seat: own }, own, true), mode).toBe(1);
    }
  });

  it('nennt Fehlwurf, was der Modus so wertet oder nicht in der Scheibe steckt', () => {
    const dart = { fieldId: 'S20', points: 0, isDouble: false, bounced: false } as const;
    expect([isMissed(dart), isMissed({ ...dart, missed: true }), isMissed({ ...dart, bounced: true }), isMissed({ ...dart, fieldId: 'MISS' })]).toEqual([false, true, true, true]);
  });
});

describe('Leiter', () => {
  it('ein Turniersieg gegen denselben Gegner entwertet ein offenes Leitermatch nicht', () => {
    const save = cityPlayer();
    const open = find(save, 'bruno');
    expect(open.id).toBe('ladder:bruno:1');
    const cup: SaveV2 = { ...save, career: { ...save.career, cup: createCup(1) } };
    const cupMatch: CareerMatch = { ...openMatches(cup.career)[0], opponent: open.opponent };
    const later = bookMatch(cup, cupMatch, [2, 0], DAY).save;
    expect(later.career.beaten.bruno).toBe(2);
    expect(find(later, 'bruno').id).toBe(open.id);
    const won = bookMatch(parseSave(JSON.parse(JSON.stringify(later))) as SaveV2, find(later, 'bruno'), [2, 0], DAY);
    expect(won).toMatchObject({ won: true });
    expect(won.save.career.beaten.bruno).toBe(3);
    // Und derselbe Sieg zahlt kein zweites Mal.
    expect(find(won.save, 'bruno').id).toBe('ladder:bruno:2');
  });

  it('führt von der Kneipe über den Verein ins Turnier', () => {
    let save = defaultSave();
    expect(openMatches(save.career).map((m) => [m.opponent.id, m.format.out])).toEqual([['heinz', 'single'], ['mia', 'single'], ['kalle', 'single']]);
    save = beat(save, 'heinz', 'mia');
    expect(save.career.tier).toBe('kneipe');
    const last = bookMatch(save, find(save, 'kalle'), [1, 0], DAY);
    expect(last).toMatchObject({ tierUp: 'verein', won: true, unlocked: ['set:mitternacht'] });
    save = last.save;
    expect(openMatches(save.career).map((m) => m.opponent.id)).toEqual(['heinz', 'mia', 'kalle', 'bruno', 'selma']);
    expect(openMatches(save.career).every((m) => m.format.out === 'double')).toBe(true);
    expect(canStartCup(save.career)).toBe(false);
    save = beat(save, 'bruno', 'selma');
    expect(save.career.tier).toBe('stadt');
    expect(canStartCup(save.career)).toBe(true);
  });

  it('geschlagene Gegner kommen stärker und in anderen Farben zurück', () => {
    for (const { id, strength } of RIVALS) {
      const visits = [0, 1, 2, 9].map((times) => opponentAt(id, times));
      const growths = id === 'rex' ? [0, 4, 8, 10] : [0, 4, 8, 20];
      expect(visits.map((o) => o.growth)).toEqual(growths);
      expect(visits.map((o) => o.strength)).toEqual(growths.map((growth) => strength + growth));
      expect(new Set(visits.slice(0, 3).map((o) => JSON.stringify(o.palette))).size).toBe(3);
    }
    expect(opponentAt('rex', 50).strength).toBe(85);
    const save = win(defaultSave(), 'kalle');
    expect(careerConfig(find(save, 'kalle'), LENA, 5)).toMatchObject({
      matchId: 'ladder:kalle:1', seed: 5, seats: [{ name: 'Lena' }, { name: 'Kalle', rivalId: 'kalle', strengthOffset: 4 }]
    });
  });

  it('im Turnier wachsen die Gegner mit den Pokalen, nicht mit gewonnenen Revanchen', () => {
    const strengths = (id: string, beaten: number, cups: number): number => cupOpponentAt(id, beaten, cups).strength;
    expect([0, 1, 5].map((beaten) => strengths('selma', beaten, 0))).toEqual([57, 57, 57]);
    expect([0, 1, 4, 9].map((cups) => strengths('selma', 0, cups))).toEqual([57, 60, 69, 69]);
    // Rex steht immer über Dr. Frost und endet bei seiner bisherigen Höchststärke.
    expect([0, 1, 2, 3, 4, 5, 20].map((cups) => strengths('rex', cups, cups))).toEqual([59, 65, 71, 77, 83, 85, 85]);
    for (let cups = 0; cups < 9; cups += 1) expect(strengths('rex', 0, cups)).toBeGreaterThan(strengths('selma', 0, cups));
    expect(cupOpponentAt('rex', 1, 1)).toMatchObject({ growth: 6, palette: opponentAt('rex', 1).palette });
  });

  it('im Verein genügt ein Leg, erst Dr. Frost verlangt zwei', () => {
    const save = beat(defaultSave(), 'heinz', 'mia', 'kalle');
    expect(['heinz', 'bruno', 'selma'].map((id) => find(save, id).format)).toMatchObject([
      { start: 301, out: 'double', legsToWin: 1 }, { start: 301, out: 'double', legsToWin: 1 }, { start: 301, out: 'double', legsToWin: 2 }
    ]);
  });

  it('jeder Gegner und Turniergast ist mit seiner Figur spielbar', () => {
    for (const id of [...RIVALS.map((r) => r.id), ...CUP_GUESTS, ...TOUR]) {
      const opponent = opponentAt(id, 0);
      expect(opponent.baseId).toBe(id);
      expect(rivalById(id).strength).toBe(opponent.strength);
      const cfg = careerConfig({ id: 'x', kind: 'cup', opponent, format: { mode: 'x01', start: 301, out: 'double', legsToWin: 1 } }, LENA, 1);
      const seats = [cfg.seats[1]];
      const state = createMatch({ ...cfg, seats }, { engine: engineFor('x01'), planBotDart });
      expect(planBotDart(state, { matchSeed: 1, leg: 0, visit: 0, seat: 0, dart: 0 }).settled).toBeDefined();
      expect(careerDe.opponents[id]).toBeTruthy();
    }
  });
});

/** Gewinnt alle vier Runden der Kronenmeisterschaft. */
const winCrown = (from: SaveV2): SaveV2 => {
  let save: SaveV2 = { ...from, career: startCup(from.career, 'krone') };
  while (save.career.cup?.status === 'running') {
    const match = openMatches(save.career).find(({ kind }) => kind === 'cup');
    if (!match) throw new Error('keine Runde offen');
    save = bookMatch(save, match, [match.format.legsToWin, 0], DAY).save;
  }
  return save;
};

describe('Kronenmeisterschaft', () => {
  const champion = (): SaveV2 => winCup(cityPlayer());

  it('hat 16 verschiedene Teilnehmer, Kron wartet ganz unten', () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const cup = createCrown(seed);
      expect(new Set(cup.slots).size).toBe(16);
      expect([cup.slots[0], cup.slots[15]]).toEqual([PLAYER, 'kron']);
      expect(cup.slots.indexOf('rex')).toBeGreaterThan(7);
      expect(createCrown(seed)).toEqual(cup);
    }
  });

  it('öffnet erst nach dem Stadtpokal und spielt vier Runden 501 im Palast, das Finale über drei Legs', () => {
    const city = cityPlayer().career;
    expect(canStartCrown(city)).toBe(false);
    expect(startCup(city, 'krone').cup).toEqual(city.cup);
    let save: SaveV2 = { ...champion(), career: startCup(champion().career, 'krone') };
    const legs: number[] = [];
    while (save.career.cup?.status === 'running') {
      const match = openMatches(save.career).find(({ kind }) => kind === 'cup')!;
      expect(match).toMatchObject({ cup: 'krone', format: { start: 501, out: 'double' } });
      expect(venueOf(match)).toBe('palast');
      legs.push(match.format.legsToWin);
      save = bookMatch(save, match, [match.format.legsToWin, 0], DAY).save;
    }
    expect(legs).toEqual([2, 2, 2, 3]);
    expect(save.career).toMatchObject({ cupsWon: 1, crownsWon: 1, cup: { kind: 'krone', status: 'won' } });
    expect(save.wallet.unlocked).toContain('set:kronjuwel');
    expect(hasMedal(save, 'kronenmeister')).toBe(true);
  });

  it('übersteht das Speichern, und alte Turniere bleiben gültig', () => {
    const crown = startCup(champion().career, 'krone');
    const round = (career: CareerState): CareerState => parseSave(JSON.parse(JSON.stringify({ ...defaultSave(), career })))!.career;
    expect(round(crown)).toEqual(crown);
    const old = startCup(cityPlayer().career);
    expect(old.cup).not.toHaveProperty('kind');
    expect(round(old)).toEqual(old);
    // Acht Namen reichen nicht für die Krone.
    expect(round({ ...crown, cup: { ...crown.cup!, slots: crown.cup!.slots.slice(0, 8) } }).cup).toBeNull();
  });

  it('zählt auch eine Niederlage als Teilnahme, das Turnier läuft ohne einen zu Ende', () => {
    const save: SaveV2 = { ...champion(), career: startCup(champion().career, 'krone') };
    const match = openMatches(save.career).find(({ kind }) => kind === 'cup')!;
    const { career } = bookMatch(save, match, [0, 2], DAY).save;
    expect(career.cup).toMatchObject({ status: 'lost' });
    expect(career.cup?.results).toHaveLength(15);
    expect(career.crownsWon ?? 0).toBe(0);
    expect(canStartCrown(career)).toBe(true);
  });
});

describe('Turnier', () => {
  it('hat acht verschiedene Teilnehmer und ist für denselben Startwert gleich', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const cup = createCup(seed);
      expect(new Set(cup.slots).size).toBe(8);
      expect(cup.slots).toEqual(expect.arrayContaining([PLAYER, 'rex', 'bruno', 'selma']));
      expect(cup.slots.indexOf('rex')).toBeGreaterThan(3);
      expect(createCup(seed)).toEqual(cup);
      expect(resolveRound(cup, [2, 0], strengthOf)).toEqual(resolveRound(cup, [2, 0], strengthOf));
    }
    expect(new Set(Array.from({ length: 50 }, (_, seed) => createCup(seed).slots.join())).size).toBeGreaterThan(20);
  });

  it('bringt den Spieler mit drei Siegen zum Pokal', () => {
    let cup = createCup(3);
    for (const round of [0, 1, 2]) {
      expect(nextPlayerMatch(cup)?.round).toBe(round);
      expect(cupPairs(cup, round)).toHaveLength(4 >> round);
      cup = resolveRound(cup, [2, 1], strengthOf);
    }
    expect(cup.status).toBe('won');
    expect(cup.results).toHaveLength(7);
    expect(cup.results[6]).toMatchObject({ round: 2, winner: PLAYER });
    expect(nextPlayerMatch(cup)).toBeNull();
  });

  it('spielt nach dem Ausscheiden zu Ende, Rex ist Favorit, gewinnt aber nicht immer', () => {
    let rex = 0;
    for (let seed = 0; seed < 400; seed += 1) {
      const cup = resolveRound(createCup(seed), [1, 2], strengthOf);
      expect(cup.status).toBe('lost');
      expect(cup.results).toHaveLength(7);
      expect(cup.results[6].winner).not.toBe(PLAYER);
      expect(cup.results.every((r) => Math.max(...r.legs) === 2 && (r.legs[0] > r.legs[1]) === (r.winner === r.a))).toBe(true);
      if (cup.results[6].winner === 'rex') rex += 1;
    }
    expect(rex / 400).toBeGreaterThan(0.6);
    expect(rex / 400).toBeLessThan(0.95);
  });

  it('ein beschädigtes Turnier blockiert die Karriere nicht', () => {
    const { career } = cityPlayer();
    const started = startCup(career);
    expect(canStartCup(started)).toBe(false);
    expect(startCup(started)).toBe(started);
    const cup = createCup(1);
    const broken = [{ ...cup, slots: cup.slots.map((id) => (id === PLAYER ? 'fremd' : id)) }, { ...cup, round: 1 }, { ...cup, slots: [...cup.slots].reverse() }];
    for (const entry of broken) {
      expect(openMatches({ ...career, cup: entry }).every((m) => m.kind === 'ladder')).toBe(true);
      expect(canStartCup({ ...career, cup: entry })).toBe(true);
    }
  });

  it('unbekannte Namen in einem beschädigten Zwischenstand werfen keinen Fehler', () => {
    const { career } = cityPlayer();
    const played = resolveRound(createCup(1), [2, 0], strengthOf);
    for (const broken of [1, 3]) {
      const cup = { ...played, results: played.results.map((r, i) => (i === broken ? { ...r, winner: '' } : r)) };
      expect(openMatches({ ...career, cup }).every((m) => m.kind === 'ladder')).toBe(true);
      expect(canStartCup({ ...career, cup })).toBe(true);
    }
  });

  it('ein Match, das zum Stand des Turniers nicht mehr passt, bringt keinen zweiten Pokal', () => {
    const city = cityPlayer();
    let save: SaveV2 = { ...city, career: startCup(city.career) };
    const [first] = openMatches(save.career);
    save = bookMatch(save, first, [2, 0], DAY).save;
    expect(bookMatch(save, first, [0, 2], DAY).save.career.cup).toEqual(save.career.cup);
    save = bookMatch(save, openMatches(save.career)[0], [2, 0], DAY).save;
    const [final] = openMatches(save.career);
    save = bookMatch(save, final, [2, 0], DAY).save;
    expect(save.career.cupsWon).toBe(1);
    const again = bookMatch(save, final, [2, 0], DAY);
    expect(again).toMatchObject({ cupWon: null, coins: 10 + final.opponent.strength });
    expect(again.save.career).toMatchObject({ cupsWon: 1, cup: save.career.cup });
  });

  it('übersteht Speichern und Laden mitten im Turnier', () => {
    const save = cityPlayer();
    const running = { ...save, career: startCup(save.career) };
    const played = bookMatch(running, openMatches(running.career)[0], [2, 0], DAY).save;
    expect(played.career.cup?.round).toBe(1);
    expect(parseSave(JSON.parse(JSON.stringify(played)))).toEqual({ ...played, updatedAt: '' });
  });
});

describe('Münzen und Freischaltungen', () => {
  it('eine Niederlage nimmt weder Münzen noch Freischaltungen noch die Stufe', () => {
    const roll = mulberry(7);
    let save = defaultSave();
    for (let i = 0; i < 400; i += 1) {
      if (canStartCup(save.career)) save = { ...save, career: startCup(save.career) };
      const open = openMatches(save.career);
      const match = open[Math.floor(roll() * open.length)];
      const won = roll() < 0.5;
      const after = bookMatch(save, match, won ? [match.format.legsToWin, 0] : [0, match.format.legsToWin], DAY).save;
      expect(after.wallet.coins).toBeGreaterThan(save.wallet.coins);
      expect(after.wallet.unlocked).toEqual(expect.arrayContaining(save.wallet.unlocked));
      expect(['kneipe', 'verein', 'stadt'].indexOf(after.career.tier)).toBeGreaterThanOrEqual(['kneipe', 'verein', 'stadt'].indexOf(save.career.tier));
      expect(after.career.cupsWon).toBeGreaterThanOrEqual(save.career.cupsWon);
      if (!won) expect(after.career.beaten).toEqual(save.career.beaten);
      save = after;
    }
    expect(save.career.cupsWon).toBeGreaterThan(0);
  });

  it('jede Freischaltung ist erreichbar', () => {
    let save = winCrown(winCup(cityPlayer()));
    save = { ...save, career: { ...save.career, league: { automat1: 1 }, sides: { heinz: { step: 5 } }, tale: { chapter: null, step: 0, flags: [], done: CHAPTERS.map(({ id }) => id) } } };
    // Oft geschlagene Gegner zahlen weniger, es dauert, aber es reicht.
    for (let i = 0; i < 1200; i += 1) save = win(save, 'heinz');
    for (const { id, price } of UNLOCKS) {
      if (price > 0) save = { ...save, wallet: buy(save, id) ?? save.wallet };
    }
    // Der Rest liegt bei Lotte und kostet Lose
    for (const { id } of PRIZES) {
      save.arcade = { ...arcadeOf(save, '2026-12-28'), tickets: 100 };
      expect(redeem(save, { prize: id }, '2026-12-28'), id).toBe(true);
    }
    expect([...save.wallet.unlocked].sort()).toEqual(UNLOCKS.map((u) => u.id).sort());
    expect(UNLOCKS.every(({ id }) => isUnlocked(save.wallet, id))).toBe(true);
  });

  it('der erste Pokal zahlt voll, jeder weitere derselben Art weniger', () => {
    const save = defaultSave();
    const won = { ...save, career: { ...save.career, cupsWon: 2, crownsWon: 1 } };
    expect([cupCoins(save), cupCoins(save, 'krone')]).toEqual([COINS.cupWin, COINS.crownWin]);
    expect([cupCoins(won), cupCoins(won, 'krone')]).toEqual([COINS.cupWin * 0.4, COINS.crownWin * 0.4]);
    // Beim Buchen gilt der Stand davor.
    expect(winCup(cityPlayer()).wallet.coins).toBeGreaterThan(COINS.cupWin);
  });

  it('staffelt die Preise: Kleines gleich, Gutes nach ein paar Abenden, Traumstücke viel später', () => {
    const goods = UNLOCKS.filter(({ price }) => price > 0);
    const between = (from: number, to: number): number => goods.filter(({ price }) => price >= from && price <= to).length;
    // Ein mittlerer Spieler verdient rund 250 Münzen je Abend, siehe docs/messwerte.md.
    expect(goods.filter(({ price, needs }) => price <= 130 && needs === 'kneipe').length).toBeGreaterThanOrEqual(8);
    expect(between(250, 650)).toBeGreaterThanOrEqual(10);
    expect(between(900, 1500)).toBeGreaterThanOrEqual(4);
    expect(goods.reduce((sum, { price }) => sum + price, 0)).toBeGreaterThan(15_000);
  });

  it('verkauft nur, was offen, bezahlbar und noch nicht da ist', () => {
    const rich: SaveV2 = { ...defaultSave(), wallet: { coins: 1000, unlocked: [] } };
    expect(buy(rich, 'set:waldlaeufer')).toEqual({ coins: 850, unlocked: ['set:waldlaeufer'] });
    expect(buy({ ...rich, wallet: { coins: 149, unlocked: [] } }, 'set:waldlaeufer')).toBeNull();
    expect(buy({ ...rich, wallet: { coins: 880, unlocked: ['set:waldlaeufer'] } }, 'set:waldlaeufer')).toBeNull();
    for (const id of ['set:dampfhammer', 'geste:heinz', 'set:mitternacht', 'set:thronfolger', 'set:stammgast', 'quatsch']) expect(buy(rich, id)).toBeNull();
    expect(buy(win(rich, 'heinz'), 'geste:heinz')).not.toBeNull();
  });

  it('kennt nur Dinge, die es gibt, und lässt genug von Anfang an frei', () => {
    const keys = (kind: string): string[] => UNLOCKS.filter((u) => u.id.startsWith(`${kind}:`)).map((u) => u.id.split(':')[1]);
    expect(new Set(UNLOCKS.map((u) => u.id)).size).toBe(UNLOCKS.length);
    const sets = DART_SETS.map((set) => set.id);
    expect(sets).toEqual(expect.arrayContaining(keys('set')));
    expect(sets.filter((id) => isUnlocked(defaultSave().wallet, `set:${id}`)).length).toBeGreaterThanOrEqual(6);
    expect(keys('flight')).toEqual([]);
    expect([...RIVALS.map((r) => r.id), 'lotte']).toEqual(expect.arrayContaining(keys('geste')));
    for (const { id, needs } of UNLOCKS) {
      if (!id.startsWith('set:')) expect(careerDe.unlockName(id), id).toBeTruthy();
      expect(careerDe.shop.needs(needs)).not.toContain('undefined');
    }
    // Auch was von Anfang an frei ist, braucht in der Auswahl einen Namen.
    for (const outfit of [0, 1, 2]) expect(careerDe.unlockName(`outfit:${outfit}`)).toBeTruthy();
  });
});

/** Die Erfolge aus der Zeit vor den Orden. Ihre Kennungen stehen in alten Spielständen. */
const ELEVEN = ['erstesLeg', 'hunderter', 'erste180', 'hohesFinish', 'tausendDarts', 'fuenfzigLegs', 'stammgast', 'vereinsmeister', 'stadtmeister', 'revanche', 'steckerZiehen'];

describe('Erfolge', () => {
  it('sind als Orden alle erreichbar und werden einmal mit Datum vermerkt', () => {
    expect(newMedals(defaultSave())).toEqual([]);
    const cup = winCup(cityPlayer());
    const champion = win({ ...cup, career: { ...cup.career, league: { automat1: 1 } } }, 'heinz');
    const stats = { ...champion.stats, darts: 1000, legsWon: 50, highestVisit: 180, count180: 1, highestCheckout: 100 };
    const save = { ...champion, stats };
    expect([...Object.keys(champion.achievements), ...newMedals(save)]).toEqual(expect.arrayContaining(ELEVEN));
    expect(champion.achievements.stammgast).toBe(DAY);
    const again = bookMatch(champion, find(champion, 'mia'), [2, 0], '2026-12-25');
    expect(again.achievements).toEqual([]);
    expect(again.save.achievements).toEqual(champion.achievements);
  });
});

describe('Tagesziel', () => {
  it('ist je Kalendertag fest und wechselt über die Tage', () => {
    const days = Array.from({ length: 365 }, (_, i) => `20${27 + Math.floor(i / 336)}-${String(1 + (Math.floor(i / 28) % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`);
    for (const day of days) expect(goalForDay(day)).toBe(goalForDay(day));
    expect(new Set(days.map((day) => goalForDay(day).id)).size).toBe(DAILY_GOALS.length);
    expect(DAILY_GOALS.map((g) => g.id).sort()).toEqual(Object.keys(careerDe.daily.goals).sort());
    for (const goal of DAILY_GOALS) if (goal.target > 1) expect(careerDe.daily.goals[goal.id]).toContain(String(goal.target));
  });

  it('beginnt erst am nächsten Tag neu, auch bei zurückgestellter Uhr', () => {
    const today = addProgress(dailyFor(null, DAY), 1);
    expect(dailyFor(today, DAY)).toBe(today);
    expect(dailyFor(today, '2026-12-22')).toBe(today);
    // Eine einmal weit vorgestellte Uhr sperrt das Ziel nicht bis dahin.
    expect(dailyFor({ ...today, day: '2030-01-01' }, DAY)).toMatchObject({ day: DAY, progress: 0 });
    expect(dailyFor({ ...today, day: '2027-01-01' }, '2026-12-30')).toMatchObject({ day: '2027-01-01' });
    expect(dailyFor(today, '2026-12-25')).toMatchObject({ day: '2026-12-25', progress: 0, done: false });
    expect(dailyFor({ ...today, goalId: 'gibtsNicht' }, DAY)).toMatchObject({ progress: 0, goalId: goalForDay(DAY).id });
  });

  it('zahlt genau einmal und nur für den Tag, an dem das Match begann', () => {
    const save = withDaily(defaultSave(), DAY);
    const goalId = save.daily?.goalId ?? '';
    const target = goalById(goalId)?.target ?? 0;
    const cfg = careerConfig(find(save, 'heinz'), LENA, 1);
    const fresh = startRecorder(createMatch(cfg, { engine: engineFor('x01'), planBotDart }), { day: DAY, goalId, assist: 'locker' });
    if (!fresh) throw new Error('Kein Protokoll');
    const rec = { ...fresh, tally: { ...fresh.tally, goalSteps: target + 3 } };
    const booked = bookRecord(save, rec);
    expect(booked).toMatchObject({ dailyDone: true, coins: COINS.daily, save: { daily: { progress: target, done: true } } });
    expect(bookRecord(booked.save, rec)).toMatchObject({ dailyDone: false, coins: 0 });
    const tomorrow = withDaily(save, '2026-12-25');
    expect(bookRecord(tomorrow, rec).save.daily).toEqual(tomorrow.daily);
  });
});
