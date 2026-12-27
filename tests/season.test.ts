import { describe, expect, it } from 'vitest';
import { settle, parseUnseen } from '../src/game/album/award';
import { bookById, careerConfig, forfeit, matchById, nextMatch, nextUp, openMatches, startCup } from '../src/game/career/career';
import { PLAYER } from '../src/game/career/cup';
import { TOUR } from '../src/game/career/ladder';
import { DAYS, TWISTS, canStartSeason, dayResults, fixtures, isOver, isSeasonOpen, placeOf, seasonFormat, seasonMatch, seasonOpponent, startSeason, tableOf } from '../src/game/career/season';
import { FAME_RANKS, fameFor, fameOf, fameRank, rimOf } from '../src/game/rpg/fame';
import { isOwned } from '../src/game/rpg/wear';
import { botBanks, planBotDart } from '../src/game/ai/botPlanner';
import { createMatch, type MatchState } from '../src/game/flow/matchFlow';
import { engineFor, humanSeat } from '../src/game/flow/matchSetup';
import { OpenMatches } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave, type SaveV2, type SeasonState } from '../src/game/save/schema';

const DAY = '2026-12-27';
const fresh = (seedCounter = 5): SaveV2 => {
  const save = defaultSave();
  return { ...save, career: { ...save.career, tier: 'stadt', cupsWon: 1, beaten: { heinz: 1, mia: 1, kalle: 1, bruno: 1, selma: 1 }, seedCounter } };
};
const started = (seed?: number): SaveV2 => {
  const save = fresh(seed);
  return { ...save, career: startSeason(save.career) };
};
/** Spielt die Saison zu Ende, `won` je Spieltag. */
const finish = (save: SaveV2, won: (day: number) => boolean): SaveV2 => {
  let next = save;
  for (let match = seasonMatch(next.career); match; match = seasonMatch(next.career)) {
    const { legsToWin } = match.format;
    next = bookById(next, match.id, won(next.career.season!.results.length) ? [legsToWin, 0] : [0, legsToWin], DAY)!.save;
  }
  return next;
};

const OLD_PLAN = ['heinz', 'mia', 'jule', 'paul', 'uwe', 'kalle', 'bruno'];

describe('Kneipenliga', () => {
  it('öffnet nach dem ersten gespielten Turnier oder ab Stufe 15', () => {
    const save = defaultSave();
    expect(isSeasonOpen(save)).toBe(false);
    expect(isSeasonOpen({ ...save, stats: { ...save.stats, darts: 20 * 14 * 15 } })).toBe(true);
    expect(isSeasonOpen(fresh())).toBe(true);
    const cup = { seed: 1, round: 0, slots: [], results: [], status: 'lost' as const };
    expect(isSeasonOpen({ ...save, career: { ...save.career, cup } })).toBe(true);
    expect(isSeasonOpen({ ...save, career: { ...save.career, cup: { ...cup, status: 'running' } } })).toBe(false);
    // Das erste ist verloren, das zweite läuft: Die Liga bleibt offen.
    const first = startCup({ ...save.career, tier: 'stadt' });
    expect(isSeasonOpen({ ...save, career: first })).toBe(false);
    const second = startCup({ ...first, cup: { ...first.cup!, status: 'lost' } });
    expect(second.cup?.status).toBe('running');
    expect(isSeasonOpen({ ...save, career: second })).toBe(true);
  });

  it('jeder spielt gegen jeden genau einmal, der Stärkste kommt am letzten Tag', () => {
    for (let seed = 0; seed < 40; seed += 1) for (const division of [0, 1, 2] as const) {
      const season: SeasonState = { seed, no: 0, division, grown: 4, results: Array.from({ length: DAYS }, () => [2, 1]), titles: [0, 0, 0], fame: 0 };
      const field = fixtures(season);
      expect(new Set(field).size).toBe(DAYS);
      const pairs = field.flatMap((_, day) => dayResults(season, day).map(({ a, b }) => [a, b].sort().join('-')));
      expect(new Set(pairs).size).toBe(28);
      const strengths = field.map((id) => seasonOpponent(season, id).strength);
      expect(Math.max(...strengths)).toBe(strengths[DAYS - 1]);
      expect(tableOf(season).every(({ played }) => played === DAYS)).toBe(true);
      // Jedes Leg gewinnt einer und verliert einer.
      expect(tableOf(season).reduce((sum, { diff }) => sum + diff, 0)).toBe(0);
    }
  });

  it('Leute von auswärts losen nur in neuen Saisons mit', () => {
    for (const division of [0, 1, 2] as const) for (let seed = 1; seed < 40; seed += 1) {
      const field = fixtures({ seed, division, grown: 0, away: true });
      expect(new Set(field).size).toBe(DAYS);
      expect(field.some((id) => TOUR.includes(id)), `${division} ${seed}`).toBe(true);
      expect(field).not.toContain('kron');
      expect(fixtures({ seed, division, grown: 0 }).some((id) => TOUR.includes(id))).toBe(false);
    }
    // So sah der Spielplan schon vorher aus. Ändert er sich, vertauschen sich in laufenden Saisons die gespielten Tage.
    expect(fixtures({ seed: 5, division: 0, grown: 0 })).toEqual(OLD_PLAN);
    const save = started();
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.career.season?.away).toBe(true);
  });

  it('die Tabelle bleibt nach dem Laden dieselbe', () => {
    const save = finish(started(), (day) => day % 2 === 0);
    const again = parseSave(JSON.parse(JSON.stringify(save)))!;
    expect(again.career.season).toEqual(save.career.season);
    expect(tableOf(again.career.season!)).toEqual(tableOf(save.career.season!));
  });

  it('jede Saison hat eine andere Besonderheit', () => {
    const formats = TWISTS.map((_, no) => JSON.stringify([seasonFormat({ division: 2, no }), no === 0]));
    expect(new Set(formats).size).toBe(TWISTS.length);
    expect(seasonFormat({ division: 1, no: 1 })).toMatchObject({ in: 'double' });
    expect(seasonFormat({ division: 1, no: 2 })).toMatchObject({ board: 'soft' });
    expect(seasonFormat({ division: 2, no: 4 })).toMatchObject({ fair: true, start: 501 });
  });

  it('die ersten zwei steigen auf, der Meister bekommt Titel, Preisgeld und Ruhm', () => {
    const won = finish(started(), () => true);
    const { season } = won.career;
    expect(placeOf(season!)).toBe(1);
    expect(season).toMatchObject({ titles: [1, 0, 0], fame: 6, division: 0 });
    expect(startSeason(won.career).season).toMatchObject({ division: 1, no: 1, results: [], titles: [1, 0, 0], fame: 6 });
  });

  it('wer Letzter wird, bleibt in seiner Klasse', () => {
    const lost = finish(started(), () => false);
    expect(placeOf(lost.career.season!)).toBe(8);
    expect(lost.career.season).toMatchObject({ titles: [0, 0, 0], fame: 1 });
    const top: SaveV2 = { ...lost, career: { ...lost.career, season: { ...lost.career.season!, division: 2 } } };
    expect(startSeason(top.career).season?.division).toBe(2);
  });

  it('derselbe Spieltag zahlt nur einmal und macht niemanden in der Leiter stärker', () => {
    const save = started();
    const { id, opponent } = seasonMatch(save.career)!;
    const booked = bookById(save, id, [2, 0], DAY)!;
    expect(booked.coins).toBe(10 + opponent.strength);
    expect(booked.season).toEqual({ day: 0, end: null });
    expect(booked.save.career.beaten).toEqual(save.career.beaten);
    expect(booked.save.album?.rivals[opponent.id].won).toBeGreaterThan(0);
    expect(bookById(booked.save, id, [2, 0], DAY)).toBeNull();
    expect(matchById(booked.save.career, id)).toBeNull();
    expect(nextMatch(booked.save.career, { ...seasonMatch(save.career)! })?.id).toBe(`saison:${save.career.season!.seed}:1`);
  });

  it('steht hinter dem Turnier und vor der Leiter', () => {
    expect(nextUp(started().career)?.kind).toBe('season');
    expect(openMatches(started().career)[0].kind).toBe('season');
    expect(canStartSeason(started())).toBe(false);
    expect(startSeason(started().career)).toEqual(started().career);
  });

  it('ein verworfenes Ligaspiel ist verloren, am letzten Tag endet die Saison', () => {
    let save = started();
    const { id } = seasonMatch(save.career)!;
    const lost = forfeit(save, id, 1)!;
    expect(lost.save.career.season?.results).toEqual([[1, 2]]);
    expect(lost.save.wallet.coins).toBe(save.wallet.coins);
    expect(forfeit(lost.save, id, 1)).toBeNull();
    for (let day = 0; day < DAYS - 1; day += 1) save = bookById(save, seasonMatch(save.career)!.id, [2, 0], DAY)!.save;
    const last = forfeit(save, seasonMatch(save.career)!.id, 0)!;
    expect(last.end?.place).toBeGreaterThan(0);
    expect(last.save.wallet.coins).toBe(save.wallet.coins + last.end!.coins);
    expect(isOver(last.save.career.season!)).toBe(true);
  });

  it('ein offenes Ligaspiel hat seinen eigenen Platz neben Turnier und freiem Spiel', () => {
    const map = new Map<string, string>();
    const open = new OpenMatches({ getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => void map.set(key, value), removeItem: (key: string) => void map.delete(key) } as never);
    const match = seasonMatch(started().career)!;
    const cfg = careerConfig(match, humanSeat('Lena', 'owner'), 1);
    const state: MatchState = { ...createMatch(cfg, { engine: engineFor(cfg.format.mode), planBotDart, botBanks }), phase: 'aiming' };
    open.save(match.id, state);
    open.save('frei', { ...state, matchId: 'frei' });
    expect(open.list().map(({ matchId }) => matchId)).toEqual([match.id, 'frei']);
  });

  it('beschädigte Stände laden trotzdem', () => {
    const base = started();
    const load = (season: unknown): SeasonState | undefined => parseSave(JSON.parse(JSON.stringify({ ...base, career: { ...base.career, season } })))!.career.season;
    expect(load('kaputt')).toBeUndefined();
    expect(load({ seed: 3, no: 1, division: 9, results: [[1, 1]], titles: [2], fame: 4 })).toMatchObject({ division: 2, results: [], titles: [2, 0, 0], fame: 4 });
    expect(tableOf(load({})!)).toHaveLength(8);
    expect(tableOf(load({})!)[0].id).toBe(PLAYER);
  });
});

describe('Ruhm', () => {
  const holder = (fame: number, xp = 0): SaveV2 => ({ ...fresh(), career: { ...fresh().career, season: { ...started().career.season!, fame } }, rpg: { ...parseSave({ ...defaultSave(), rpg: { xp: 0 } })!.rpg!, xp } });

  it('kommt aus der Liga und nach Stufe 30 aus Erfahrung', () => {
    expect(fameOf(holder(5))).toBe(5);
    expect(fameOf(holder(5, 17400 + 1100))).toBe(7);
    expect(fameOf({ ...holder(0, 9000), career: fresh().career })).toBe(0);
  });

  it('Ränge steigen stetig und hören nie auf', () => {
    for (let rank = 1; rank < 20; rank += 1) {
      expect(fameFor(rank + 1)).toBeGreaterThan(fameFor(rank));
      expect(fameRank(fameFor(rank))).toBe(rank);
      expect(fameRank(fameFor(rank) - 1)).toBe(rank - 1);
    }
    expect(rimOf(0)).toBeNull();
    expect(rimOf(FAME_RANKS[FAME_RANKS.length - 1].fame)).toBe('neon');
  });

  it('ein neuer Rang wird einmal gefeiert und schaltet die Leuchtfarbe frei', () => {
    const award = settle(holder(8), DAY)!;
    expect(award.fame).toBe(2);
    expect(settle(award.save, DAY)?.fame ?? null).toBeNull();
    expect(isOwned(holder(8), 'glow', 'bernstein')).toBe(true);
    expect(isOwned(holder(7), 'glow', 'bernstein')).toBe(false);
  });

  it('Ehrungen überstehen das Schließen der App', () => {
    const items = [{ kind: 'season', end: { division: 1, place: 2, up: true, coins: 150, fame: 6 } }, { kind: 'fame', rank: 3 }];
    expect(parseUnseen(JSON.parse(JSON.stringify(items)))).toEqual(items);
    expect(parseUnseen([{ kind: 'season', end: { division: 5 } }, { kind: 'fame', rank: 0 }, { kind: 'season' }])).toEqual([]);
  });
});
