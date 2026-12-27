import { botBanks, planBotDart } from '../../src/game/ai/botPlanner';
import { settle } from '../../src/game/album/award';
import { COASTERS, coastersOf } from '../../src/game/album/coasters';
import { MEDALS } from '../../src/game/album/medals';
import { CARD_IDS, STAGES, cardMatch, recordOf, rivalShare } from '../../src/game/album/rivals';
import { bookById, bookRecord, buy, canStartCup, careerConfig, openMatches, payFactor, payRound, priceOf, pubRound, startCup, UNLOCKS, withDaily, type CareerMatch } from '../../src/game/career/career';
import { leagueConfig, nextStep } from '../../src/game/career/league';
import { canStartSeason, isOver, startSeason } from '../../src/game/career/season';
import { fameOf, fameRank } from '../../src/game/rpg/fame';
import { acceptDuel, offeredStake } from '../../src/game/career/feud';
import { emptied, isDue, record, startRecorder } from '../../src/game/career/stats';
import { dartSetById } from '../../src/game/darts/catalogue';
import { accept, isFull } from '../../src/game/extras/errands';
import { ExtrasKeeper } from '../../src/game/extras/keeper';
import { taskOf, weekOf, weeklyMatchId, weeklySeed } from '../../src/game/extras/weekly';
import { ARCADE_MODE_IDS } from '../../src/game/flow/modes/arcadeModes';
import { createMatch, skipToHuman, type FlowDeps, type MatchConfig, type SeatConfig } from '../../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, matchConfig } from '../../src/game/flow/matchSetup';
import { createRng, hashInts } from '../../src/game/rules/rng';
import { playerLevel, practise, rpgOf, skillLevels } from '../../src/game/rpg/player';
import { TALENT_IDS, canLearn, flipSide, learn } from '../../src/game/rpg/talents';
import { setLevel } from '../../src/game/rpg/setLevel';
import { SKILL_IDS } from '../../src/game/rpg/state';
import { defaultSave, type SaveV2 } from '../../src/game/save/schema';

/** Wer wirft hier statt eines Menschen, und wie viele Sterne holt er in einer Übung. */
const PLAYERS = [
  { name: 'schwach', rival: 'heinz', offset: 0, stars: [0.35, 0.45, 0.15] },
  { name: 'mittel', rival: 'kalle', offset: 6, stars: [0.15, 0.45, 0.35] },
  { name: 'stark', rival: 'selma', offset: 4, stars: [0, 0.35, 0.6] }
] as const;
/** Eine Sitzung dauert rund 20 Minuten. */
const MATCHES = 3;
const DRILLS = 2;
/** Die Bombe entschärfen nur Menschen gemeinsam. */
const MODES = ARCADE_MODE_IDS.filter((id) => id !== 'bomb');
const MARKS = [1, 2, 3, 5, 10, 20, 30, 45, 60, 90, 120];

interface Row { coins: number; earned: number; level: number; dart: number; skills: number; bought: number; medals: number; coasters: number; cards: number; tier: string; cups: number; seasons: number; duels: number; fame: number; kb: number; division: string; news: number }

const play = (save: SaveV2, player: (typeof PLAYERS)[number], seed: number, sessions: number): Row[] => {
  const store = { data: save, update: (edit: (save: SaveV2) => void) => edit(store.data) };
  let day = '';
  const keeper = new ExtrasKeeper(store, () => day);
  const rng = createRng(seed);
  const rows: Row[] = [];
  let [earned, count] = [0, 0];
  const own: SeatConfig = { ...botSeat('Du', player.rival, player.offset), profile: 'owner' };

  const run = (cfg: MatchConfig, career: boolean): void => {
    const deps: FlowDeps = { engine: engineFor(cfg.format.mode), planBotDart, botBanks };
    const start = createMatch({ ...cfg, seats: cfg.seats.map((seat) => (seat.profile === 'owner' ? { ...own, gear: { set: dartSetById(store.data.owner.dart.barrelId).id } as never } : seat)) }, deps);
    const { daily } = store.data;
    let rec = startRecorder(start, { day, goalId: daily && !daily.done ? daily.goalId : null, assist: 'normal' });
    keeper.begin(start);
    const { state, effects } = skipToHuman(start, deps);
    for (const effect of effects) {
      if (rec) {
        rec = record(rec, effect);
        if (isDue(rec, effect)) {
          store.data = bookRecord(store.data, rec).save;
          rec = emptied(rec);
        }
      }
      keeper.follow(effect, state);
    }
    if (career) store.data = bookById(store.data, state.matchId, [state.unitsWon[0], state.unitsWon[1]], day)?.save ?? store.data;
  };
  const summary = (): Omit<Row, 'kb' | 'coins' | 'earned' | 'news' | 'tier' | 'cups' | 'division'> => {
    const { data } = store;
    const { season } = data.career;
    return {
      seasons: season ? season.no + (isOver(season) ? 1 : 0) : 0,
      duels: Object.values(data.career.feud?.series ?? {}).reduce((sum, [won, lost]) => sum + won + lost, 0),
      fame: fameRank(fameOf(data)),
      level: playerLevel(rpgOf(data)).level,
      dart: setLevel(data.setStats?.[dartSetById(data.owner.dart.barrelId).id]).level,
      skills: Object.values(skillLevels(rpgOf(data))).reduce((sum, n) => sum + n, 0),
      bought: data.wallet.unlocked.length,
      medals: MEDALS.filter(({ id }) => id in data.achievements).length,
      coasters: Object.keys(coastersOf(data).found).length,
      cards: Math.round(rivalShare(data) * 6 * CARD_IDS.length)
    };
  };

  for (let session = 1; session <= sessions; session += 1) {
    const before = summary();
    const purse = store.data.wallet.coins;
    day = new Date(Date.UTC(2026, 11, 26) + session * 86_400_000).toISOString().slice(0, 10);
    store.data = withDaily(store.data, day);
    for (const who of ['heinz', 'kalle', 'bruno', 'mia', 'lotte', 'selma', 'rex']) if (!isFull(store.data)) store.data.errands = accept(store.data, who);
    for (let n = 0; n < MATCHES; n += 1) {
      if (canStartCup(store.data.career)) store.data = { ...store.data, career: startCup(store.data.career) };
      if (canStartSeason(store.data)) store.data = { ...store.data, career: startSeason(store.data.career) };
      const { career, wallet } = store.data;
      const taken = acceptDuel(career, wallet.coins, offeredStake(career, wallet.coins));
      if (taken) store.data = { ...store.data, career: taken.career, wallet: { ...wallet, coins: taken.coins } };
      const all: CareerMatch[] = openMatches(store.data.career);
      const [cup, season, duel] = (['cup', 'season', 'feud'] as const).map((kind) => all.find((entry) => entry.kind === kind));
      const list = all.filter(({ kind }) => kind === 'ladder');
      // Wer beides hat, wechselt ab. Sonst nimmt die Liga zwei von drei Matches.
      const ladder = duel ?? (cup && season ? (count % 2 ? cup : season) : cup) ?? (season && count % 3 !== 0 ? season : list[count % list.length]);
      // Zahlt die Leiter weniger, lockt die nächste Stufe im Album, dort gibt es für den ersten Sieg das Doppelte.
      const cards = payFactor(store.data.career, ladder) < 1 ? CARD_IDS.flatMap((id) => STAGES.flatMap((stage) => (recordOf(store.data, id).stages[stage - 1] === 0 ? (cardMatch(store.data, id, stage) ?? []) : []))) : [];
      const match = cards.sort((a, b) => a.opponent.strength - b.opponent.strength)[0] ?? ladder;
      count += 1;
      run(careerConfig(match, own, hashInts(seed, session, n)), true);
    }
    const step = nextStep(store.data.career);
    if (session % 3 === 0 && step) run(leagueConfig(store.data.career, step, own, hashInts(seed, session, 9)), true);
    else if (session % 7 === 1) {
      const week = weekOf(day);
      run({ ...matchConfig(taskOf(week).format, [own], weeklySeed(week)), matchId: weeklyMatchId(week) }, false);
    } else {
      const mode = MODES[session % MODES.length];
      run(matchConfig(arcadeModeFormat(mode), [own, botSeat('Lotte', 'lotte'), ...(mode === 'killer' ? [botSeat('Mia', 'mia')] : [])], hashInts(seed, session, 8)), false);
    }
    for (let n = 0; n < DRILLS; n += 1) {
      const roll = rng.next();
      const stars = 1 + player.stars.findIndex((_, i) => roll < player.stars.slice(0, i + 1).reduce((sum, share) => sum + share, 0));
      store.data = { ...store.data, rpg: practise(rpgOf(store.data), SKILL_IDS[(session * DRILLS + n) % SKILL_IDS.length], stars, day).rpg };
    }
    store.data = settle(store.data, day)?.save ?? store.data;
    earned += store.data.wallet.coins - purse;
    for (const first of TALENT_IDS) for (const id of [LUCRATIVE.includes(first) ? first : flipSide(first)]) if (canLearn(rpgOf(store.data), id)) store.data = { ...store.data, rpg: learn(rpgOf(store.data), id) };
    for (let go = true; go;) {
      const [next] = UNLOCKS.filter(({ price }) => price > 0).map((unlock) => ({ unlock, cost: priceOf(store.data, unlock) })).sort((a, b) => a.cost - b.cost).flatMap(({ unlock }) => buy(store.data, unlock.id) ?? []);
      go = next !== undefined;
      if (next) store.data = { ...store.data, wallet: next };
    }
    // Was übrig bleibt, geht in Lokalrunden, höchstens drei am Tag.
    for (let n = 0; n < 3 && store.data.wallet.coins >= pubRound(store.data, day).price; n += 1) store.data = payRound(store.data, day);
    const after = summary();
    const news = (Object.keys(before) as (keyof typeof before)[]).filter((key) => after[key] > before[key]).length;
    rows.push({ ...after, kb: JSON.stringify(store.data).length / 1024, coins: store.data.wallet.coins, earned, news, tier: store.data.career.tier, cups: store.data.career.cupsWon, division: String((store.data.career.season?.division ?? -1) + 1) });
  }
  return rows;
};

/** Verlauf ganzer Karrieren mit den echten Regeln, gemittelt über `count` Spieler. */
/** Der sparsamste Spieler nimmt immer die Seite, die Münzen bringt. */
const LUCRATIVE: readonly string[] = ['rabatt', 'tagwerk', 'anschreiben', 'auswaertsspiel', 'rampensau', 'revanche', 'bonusrunde', 'auftragsbuch', 'konfetti', 'langeLeitung'];

export const report = (count: number, sessions = 60) => PLAYERS.map((player) => {
  const all = Array.from({ length: count }, (_, i) => play({ ...defaultSave(), tutorialVersion: 2 }, player, 101 + 977 * i, sessions));
  const mean = (at: number, key: Exclude<keyof Row, 'tier' | 'division'>): number => all.reduce((sum, rows) => sum + rows[at][key], 0) / count;
  return {
    name: player.name,
    rows: MARKS.filter((n) => n <= sessions).map((n) => ({ n, ...Object.fromEntries((['earned', 'coins', 'level', 'dart', 'skills', 'bought', 'medals', 'coasters', 'cards', 'cups', 'seasons', 'duels', 'fame', 'kb'] as const).map((key) => [key, mean(n - 1, key)])) as Record<'kb' | 'duels' | 'seasons' | 'fame' | 'earned' | 'coins' | 'level' | 'dart' | 'skills' | 'bought' | 'medals' | 'coasters' | 'cards' | 'cups', number>, tiers: all.map((rows) => rows[n - 1].tier[0]).join(''), klasse: all.map((rows) => rows[n - 1].division).join('') })),
    /** Anteil der Sitzungen, in denen gar nichts Neues dazukam. */
    empty: all.flat().filter(({ news }) => news === 0).length / (count * sessions),
    /** Längste Strecke ohne Neues. */
    dry: Math.max(...all.map((rows) => rows.reduce(({ best, now }, { news }) => ({ best: Math.max(best, news ? 0 : now + 1), now: news ? 0 : now + 1 }), { best: 0, now: 0 }).best))
  };
});

export const run = (count: number, sessions: number): void => {
  console.log(`Käuflich ${UNLOCKS.filter(({ price }) => price > 0).length}, zusammen ${UNLOCKS.reduce((sum, { price }) => sum + price, 0)} Münzen, Orden ${MEDALS.length}, Deckel ${COASTERS.length}`);
  for (const { name, rows, empty, dry } of report(count, sessions)) {
    console.log(`\n${name}: Sitzungen ohne Neues ${(empty * 100).toFixed(0)} %, höchstens ${dry} hintereinander`);
    console.table(rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === 'number' ? Math.round(value * 10) / 10 : value]))));
  }
};
