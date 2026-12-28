import { botBanks, planBotDart } from '../../src/game/ai/botPlanner';
import { settle } from '../../src/game/album/award';
import { COASTERS, coastersOf } from '../../src/game/album/coasters';
import { MEDALS } from '../../src/game/album/medals';
import { CARD_IDS, STAGES, cardMatch, recordOf, rivalShare } from '../../src/game/album/rivals';
import { bookById, bookRecord, bookScene, bookSide, buy, canStartCup, careerConfig, COINS, matchById, matchCoins, openMatches, payFactor, payRound, priceOf, pubRound, startCup, UNLOCKS, withDaily, type CareerMatch } from '../../src/game/career/career';
import { isLeagueId, leagueConfig, nextStep } from '../../src/game/career/league';
import { canStartSeason, isOver, startSeason } from '../../src/game/career/season';
import { fameOf, fameRank } from '../../src/game/rpg/fame';
import { acceptDuel, offeredStake } from '../../src/game/career/feud';
import { emptied, isDue, record, startRecorder } from '../../src/game/career/stats';
import { dartSetById } from '../../src/game/darts/catalogue';
import { goalsFor } from '../../src/game/extras/goals';
import { SIDE_IDS, sideMatch, sideNow } from '../../src/game/tale/sides';
import { taleMatch, taleNow, withGift } from '../../src/game/tale/tale';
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

interface Row { coins: number; earned: number; level: number; dart: number; skills: number; bought: number; medals: number; coasters: number; cards: number; tier: string; cups: number; seasons: number; duels: number; fame: number; kb: number; division: string; news: number; from: Record<Source, number> }

/** Woher die Münzen kommen, über alle Sitzungen. */
export const SOURCES = ['Siege', 'Niederlagen', 'Turnier, Liga, Duell', 'Arcade-Liga', 'Geschichten', 'Aufträge', 'Tages- und Wochenziele', 'Automat der Woche', 'Tagesaufgabe, Zahlen, 180', 'Bierdeckel', 'Wetten'] as const;
type Source = (typeof SOURCES)[number];

const play = (save: SaveV2, player: (typeof PLAYERS)[number], seed: number, sessions: number): Row[] => {
  const store = { data: save, update: (edit: (save: SaveV2) => void) => edit(store.data) };
  let day = '';
  const keeper = new ExtrasKeeper(store, () => day);
  const rng = createRng(seed);
  const rows: Row[] = [];
  let [earned, count] = [0, 0];
  const from = Object.fromEntries(SOURCES.map((id) => [id, 0])) as Record<Source, number>;
  const pay = (source: Source, coins: number): void => {
    from[source] += coins;
    earned += coins;
  };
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
          const booked = bookRecord(store.data, rec);
          pay('Tagesaufgabe, Zahlen, 180', booked.coins);
          store.data = booked.save;
          rec = emptied(rec);
        }
      }
      for (const news of keeper.follow(effect, state)) {
        if (news.t === 'errand') pay('Aufträge', news.done.coins);
        else if (news.t === 'weekly') pay('Automat der Woche', news.result.coins);
        else pay('Tages- und Wochenziele', news.news.kind === 'card' ? ('coins' in news.news.gift ? news.news.gift.coins : 0) : news.news.coins);
      }
    }
    if (!career) return;
    const open = matchById(store.data.career, state.matchId);
    const plain = open ? matchCoins(store.data, open) : 0;
    const booking = bookById(store.data, state.matchId, [state.unitsWon[0], state.unitsWon[1]], day);
    if (!booking) return;
    const base = !booking.won ? COINS.loss : open ? plain : booking.coins;
    if (open?.kind === 'tale') pay('Geschichten', booking.coins);
    else if (isLeagueId(state.matchId)) pay('Arcade-Liga', booking.coins);
    else {
      pay(booking.won ? 'Siege' : 'Niederlagen', base);
      pay('Turnier, Liga, Duell', booking.coins - base);
    }
    store.data = booking.save;
  };
  const summary = (): Omit<Row, 'kb' | 'coins' | 'earned' | 'news' | 'from' | 'tier' | 'cups' | 'division'> => {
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

  /** Alle Szenen bis zum nächsten Match, samt Lohn und Spendenglas. */
  const tell = (): void => {
    for (let now = taleNow(store.data.career); now && !now.needs && now.step.kind !== 'match'; now = taleNow(store.data.career)) {
      if (now.step.kind === 'jar') {
        const gift = withGift(store.data.career, store.data.wallet.coins);
        if (!gift) break;
        store.data = { ...store.data, career: gift.career, wallet: { ...store.data.wallet, coins: gift.coins } };
        continue;
      }
      const booked = bookScene(store.data, now.step.id, { flags: [] });
      if (!booked) break;
      pay('Geschichten', booked.done?.coins ?? 0);
      store.data = booked.save;
    }
    for (const id of SIDE_IDS) {
      const step = sideNow(store.data, id);
      const booked = step?.kind === 'scene' ? bookSide(store.data, id, step.id) : null;
      if (!booked) continue;
      pay('Geschichten', booked.end?.coins ?? 0);
      store.data = booked.save;
    }
  };

  for (let session = 1; session <= sessions; session += 1) {
    const before = summary();
    day = new Date(Date.UTC(2026, 11, 26) + session * 86_400_000).toISOString().slice(0, 10);
    store.data = withDaily(store.data, day);
    store.data = { ...store.data, goals: goalsFor(store.data.goals, day) };
    tell();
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
      // Einmal am Abend geht es in einer Geschichte weiter.
      const story = n === 0 ? (taleMatch(store.data.career) ?? SIDE_IDS.flatMap((id) => sideMatch(store.data.career, id) ?? [])[0]) : undefined;
      const match = story ?? cards.sort((a, b) => a.opponent.strength - b.opponent.strength)[0] ?? ladder;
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
    // Etwa jede dritte Sitzung geht eine Wette auf.
    if (session % 3 === 0) {
      store.data = { ...store.data, wallet: { ...store.data.wallet, coins: store.data.wallet.coins + 40 } };
      pay('Wetten', 40);
    }
    const award = settle(store.data, day);
    pay('Bierdeckel', award?.rows.reduce((sum, { coins }) => sum + coins, 0) ?? 0);
    store.data = award?.save ?? store.data;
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
    rows.push({ ...after, from: { ...from }, kb: JSON.stringify(store.data).length / 1024, coins: store.data.wallet.coins, earned, news, tier: store.data.career.tier, cups: store.data.career.cupsWon, division: String((store.data.career.season?.division ?? -1) + 1) });
  }
  return rows;
};

/** Verlauf ganzer Karrieren mit den echten Regeln, gemittelt über `count` Spieler. */
/** Der sparsamste Spieler nimmt immer die Seite, die Münzen bringt. */
const LUCRATIVE: readonly string[] = ['rabatt', 'tagwerk', 'anschreiben', 'auswaertsspiel', 'rampensau', 'revanche', 'bonusrunde', 'auftragsbuch', 'konfetti', 'langeLeitung'];

export const report = (count: number, sessions = 60) => PLAYERS.map((player) => {
  const all = Array.from({ length: count }, (_, i) => play({ ...defaultSave(), tutorialVersion: 2 }, player, 101 + 977 * i, sessions));
  const mean = (at: number, key: Exclude<keyof Row, 'tier' | 'division' | 'from'>): number => all.reduce((sum, rows) => sum + rows[at][key], 0) / count;
  return {
    name: player.name,
    rows: MARKS.filter((n) => n <= sessions).map((n) => ({ n, ...Object.fromEntries((['earned', 'coins', 'level', 'dart', 'skills', 'bought', 'medals', 'coasters', 'cards', 'cups', 'seasons', 'duels', 'fame', 'kb'] as const).map((key) => [key, mean(n - 1, key)])) as Record<'kb' | 'duels' | 'seasons' | 'fame' | 'earned' | 'coins' | 'level' | 'dart' | 'skills' | 'bought' | 'medals' | 'coasters' | 'cards' | 'cups', number>, tiers: all.map((rows) => rows[n - 1].tier[0]).join(''), klasse: all.map((rows) => rows[n - 1].division).join('') })),
    sources: SOURCES.map((id) => ({ Quelle: id, ...Object.fromEntries([3, 10, 20, 60].filter((n) => n <= sessions).map((n) => [`nach ${n}`, Math.round(all.reduce((sum, list) => sum + list[n - 1].from[id], 0) / count)])) })),
    /** Anteil der Sitzungen, in denen gar nichts Neues dazukam. */
    empty: all.flat().filter(({ news }) => news === 0).length / (count * sessions),
    /** Längste Strecke ohne Neues. */
    dry: Math.max(...all.map((rows) => rows.reduce(({ best, now }, { news }) => ({ best: Math.max(best, news ? 0 : now + 1), now: news ? 0 : now + 1 }), { best: 0, now: 0 }).best))
  };
});

export const run = (count: number, sessions: number): void => {
  console.log(`Käuflich ${UNLOCKS.filter(({ price }) => price > 0).length}, zusammen ${UNLOCKS.reduce((sum, { price }) => sum + price, 0)} Münzen, Orden ${MEDALS.length}, Deckel ${COASTERS.length}`);
  for (const { name, rows, sources, empty, dry } of report(count, sessions)) {
    console.log(`\n${name}: Sitzungen ohne Neues ${(empty * 100).toFixed(0)} %, höchstens ${dry} hintereinander`);
    console.table(rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === 'number' ? Math.round(value * 10) / 10 : value]))));
    console.table(sources);
  }
};
