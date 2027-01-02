import { dartSetById } from '../darts/catalogue';
import { emptySetStats, mergeSetStats } from '../darts/setStats';
import { botSeat, matchConfig } from '../flow/matchSetup';
import type { MatchConfig, MatchState, SeatConfig } from '../flow/matchFlow';
import type { MatchFormat } from '../flow/modeEngine';
import type { CareerState, SaveV2 } from '../save/schema';
import { rivalById } from '../ai/roster';
import { PRIZES } from '../arcade/prizes';
import { FREE_PRINTS, PRINT_IDS, printKey } from '../darts/print';
import { PARTS, partKey } from '../rpg/parts';
import { FULL_PRACTICE, MAX_LEVEL, XP, playerLevel, rpgOf } from '../rpg/player';
import { canRelearn, hasTalent, priceFor, relearn, type TalentId } from '../rpg/talents';
import { setLevel } from '../rpg/setLevel';
import type { RpgState } from '../rpg/state';
import { albumOf, cardById, cardFactor, cardOpponent, isCardId, recordOf, withMeeting, type Stage } from '../album/rivals';
import { newMedals } from '../album/medals';
import { LEAGUE_FINAL, isLeagueId, leagueCoins, leagueWins, stepByMatch, withLeagueWin, type LeagueStep } from './league';
import { createCrown, createCup, kindOf, nextPlayerMatch, resolveRound, type CupKind, type Legs } from './cup';
import { addProgress, dailyFor } from './dailyGoal';
import { ASSISTS } from '../throw/assist';
import { houseCoins, type HouseId } from './house';
import { TIER_IDS, cupOpponentOf, ladderFormat, ladderRivals, opponentAt, opponentOf, tierAfter, tierReached, wornFactor, type Opponent, type TierId } from './ladder';
import type { Practice } from '../ai/practice';
import { feudMatch, isFeudId, nextEvening, passed, withClose, withEvening, type FeudResult } from './feud';
import { SIDE_COINS, isSideId, sideMatch, sideMatchById, sidesDone, withSideMatch, withSideScene, type SideId } from '../tale/sides';
import { isTaleId, isTaleTold, onDay, taleMatch, withScene, withTaleMatch, type SceneResult } from '../tale/tale';
import type { Chapter, MatchStep } from '../tale/chapters';
import type { VenueId } from '../bar/sites';
import { awayAt, isSeasonId, seasonMatch, withSeasonDay, type SeasonEnd } from './season';
import { chronicleOf, withTally } from './chronicle';
import { allFields, isEmptyFields, mergeFields, rankCoins, rankUps, rankXp, type FieldBook, type RankUp } from './fieldStats';
import { addStats, type Recorder } from './stats';

export const COINS = { winBase: 10, loss: 5, cupWin: 250, crownWin: 800, daily: 25 } as const;

/** Lohn mit den Talenten des Spielers. */
export const dailyCoins = (rpg: RpgState): number => COINS.daily + (hasTalent(rpg, 'tagwerk') ? 10 : 0);
/** So viel vom Preisgeld gibt es für jeden weiteren Pokal derselben Art. */
const CUP_AGAIN = 0.4;
/** Der Pokal selbst, `kind` sagt welcher. Der erste zahlt voll. */
export const cupCoins = ({ career, ...save }: Pick<SaveV2, 'career' | 'rpg' | 'stats'>, kind: CupKind = 'stadt'): number => {
  const [prize, won] = kind === 'krone' ? [COINS.crownWin, career.crownsWon ?? 0] : [COINS.cupWin, career.cupsWon];
  return prize * (won > 0 ? CUP_AGAIN : 1) + (hasTalent(rpgOf(save), 'turnierkasse') ? 100 : 0);
};
type Earner = Pick<SaveV2, 'rpg' | 'stats' | 'owner' | 'chronicle'>;

/** Lohn je weiterem Sieg in Folge, ab dem dritten. */
const STREAK = { from: 3, coins: 15 } as const;
const REVENGE = 1.5;
/** Das Lederband hat eine Tasche fürs Kleingeld. */
export const LEATHER_COINS = 3;
/** Das letzte Match gegen diese Figur ging verloren. */
const isRevenge = ({ chronicle }: Earner, vs: string): boolean => {
  const met = (chronicle?.matches ?? []).filter((note) => note.vs === vs);
  return met.length > 0 && !met[met.length - 1].won;
};
const onStreak = ({ chronicle }: Earner): boolean => {
  const last = (chronicle?.matches ?? []).filter(({ vs }) => vs !== null).slice(1 - STREAK.from);
  return last.length === STREAK.from - 1 && last.every(({ won }) => won);
};

/** Münzen für einen Sieg gegen `vs`, mit den Talenten und dem Aufschlag für weniger Wurfhilfe. */
const tipped = (save: Earner, coins: number, vs: string): number => {
  const rpg = rpgOf(save);
  const share = 1 + (hasTalent(rpg, 'trinkgeld') ? 0.1 : 0) + (hasTalent(rpg, 'auswaertsspiel') ? 0.1 : 0);
  const revenge = hasTalent(rpg, 'revanche') && isRevenge(save, vs) ? REVENGE : 1;
  return Math.round(coins * ASSISTS[save.owner.assist].coins * share * revenge) + (hasTalent(rpg, 'lauf') && onStreak(save) ? STREAK.coins : 0) + (rpg.wear?.band === 'leder' ? LEATHER_COINS : 0);
};
const winCoins = (save: Earner, { id, strength }: Pick<Opponent, 'id' | 'strength'>, factor = 1): number => tipped(save, (COINS.winBase + strength) * factor, id);
export const leagueWinCoins = (save: Earner, career: CareerState, step: LeagueStep): number => Math.round(tipped(save, leagueCoins(career, step), step.rivalId) * (hasTalent(rpgOf(save), 'bonusrunde') ? 1.25 : 1));
/** Lohn für eine Revanche von der Karte. */
export const cardCoins = (save: SaveV2, id: string, stage: Stage): number => winCoins(save, cardOpponent(id, stage), cardFactor(recordOf(save, id), stage));
/** Wie viel ein Sieg in der Leiter noch zählt. Im Turnier gibt es immer alles. */
export const payFactor = (career: CareerState, { kind, opponent }: CareerMatch): number => (kind === 'ladder' ? wornFactor(ladderWins(career, opponent.id)) : 1);
/** Lohn für einen Sieg in Leiter und Turnier, ohne den Pokal. */
export const matchCoins = (save: SaveV2, match: CareerMatch): number => winCoins(save, match.opponent, payFactor(save.career, match));
const LOG_LENGTH = 50;

// --- Matches ---------------------------------------------------------------

export interface CareerMatch {
  /** Wird zur `matchId`. So findet auch ein später fortgesetztes Match zurück zur Karriere. */
  id: string;
  /** `card` ist eine Revanche aus dem Album und zählt nicht für den Aufstieg, `season` ein Spieltag der Kneipenliga, `feud` ein Abend gegen den Erzrivalen, `tale` ein Match der Geschichte. */
  kind: 'ladder' | 'cup' | 'card' | 'season' | 'feud' | 'tale';
  opponent: Opponent;
  format: MatchFormat;
  /** Nur im Turnier: welches es ist. */
  cup?: CupKind;
  /** Nur beim Erzrivalen. */
  practice?: Practice;
  /** Nur in der Geschichte: wo es stattfindet und wie viel davon abhängt. */
  step?: MatchStep;
  /** Gehört zur Geschichte dieses Stammgasts. */
  side?: SideId;
}

const cupMatch = (career: CareerState): CareerMatch | null => {
  const next = career.cup && nextPlayerMatch(career.cup);
  if (!career.cup || !next) return null;
  return { id: `cup:${career.cup.seed}:${next.round}`, kind: 'cup', cup: kindOf(career.cup), opponent: cupOpponentOf(career, next.opponent), format: next.format };
};

/** Steht in der Kennung eines Leitermatches. Ein Turniersieg gegen denselben Gegner darf sie nicht ändern, sonst ginge ein offenes Match leer aus. */
const ladderWins = (career: CareerState, id: string): number => career.ladder?.[id] ?? career.beaten[id] ?? 0;

/** Alles, was gerade gespielt werden kann. Das Turnier steht vorn, dann das Duell und die Liga. */
export const openMatches = (career: CareerState): CareerMatch[] => {
  const cup = cupMatch(career);
  const ladder = ladderRivals(career).map((id): CareerMatch => ({
    id: `ladder:${id}:${ladderWins(career, id)}`,
    kind: 'ladder',
    opponent: opponentOf(career, id),
    format: ladderFormat(career, id)
  }));
  return [cup, feudMatch(career), seasonMatch(career), ...ladder].filter((match) => match !== null);
};

/** Matches aus Geschichten, der großen und der kleinen. */
export const isStoryId = (matchId: string): boolean => isTaleId(matchId) || isSideId(matchId);
export const isCupId = (matchId: string): boolean => matchId.startsWith('cup:');

/** Turnier, Liga und Duell: Ein begonnenes Match hat seinen eigenen Platz, und wer es verwirft, verliert es. */
export const isRankedId = (matchId: string): boolean => isCupId(matchId) || isSeasonId(matchId) || isFeudId(matchId);

/** Karriere-Match zu einer `matchId`. `null` für freie Spiele und für alles, was schon entschieden ist. */
export const matchById = (career: CareerState, matchId: string): CareerMatch | null => {
  if (isSideId(matchId)) return sideMatchById(career, matchId);
  if (!isTaleId(matchId)) return openMatches(career).find(({ id }) => id === matchId) ?? null;
  const tale = taleMatch(career);
  return tale?.id === matchId ? tale : null;
};

/** Dasselbe auch für die Karten des Albums. */
export const matchOf = (save: Pick<SaveV2, 'career' | 'album'>, matchId: string): CareerMatch | null => matchById(save.career, matchId) ?? cardById(save, matchId);

/** Was die Karriere voranbringt: erst das Turnier, dann das Duell, dann die Liga, dann wer noch nicht geschlagen ist. `null`, wenn gerade nichts fehlt. */
export const nextUp = (career: CareerState): CareerMatch | null => openMatches(career).find(({ kind, opponent }) => kind !== 'ladder' || !career.beaten[opponent.id]) ?? null;

/** So geht es nach diesem Match weiter: Revanche, nächste Turnierrunde oder nächster Spieltag. `null`, wenn Turnier oder Saison vorbei sind. */
export const nextMatch = (career: CareerState, played: CareerMatch): CareerMatch | null =>
  played.side ? sideMatch(career, played.side) : played.kind === 'tale' ? taleMatch(career) : played.kind === 'cup' ? cupMatch(career) : played.kind === 'season' ? seasonMatch(career) : played.kind === 'feud' ? nextUp(career) : openMatches(career).find(({ kind, opponent }) => kind === 'ladder' && opponent.id === played.opponent.id) ?? null;

/** Jedes Turnier hat seine Bühne. Eine Revanche gegen den Stadtmeister gibt es in der Halle, gegen den Champion im Palast. In der Liga geht es auch auswärts an den Hafen oder ins Festzelt, alles andere in der Kneipe. */
export const venueOf = (match: CareerMatch | null): VenueId => {
  if (match?.step) return match.step.site;
  if (match?.cup === 'krone' || (match?.kind === 'card' && match.opponent.baseId === 'kron')) return 'palast';
  if (match && (match.kind === 'cup' || match.opponent.baseId === 'rex')) return 'halle';
  return match?.kind === 'season' ? (awayAt(match) ?? 'kneipe') : 'kneipe';
};

/** Der Spieler sitzt immer auf Platz 0. */
export const careerConfig = (match: CareerMatch, owner: SeatConfig, seed: number): MatchConfig => {
  const { name, baseId, strength } = match.opponent;
  const rival = botSeat(name, baseId, strength - rivalById(baseId).strength);
  return { ...matchConfig(match.format, [owner, match.practice ? { ...rival, practice: match.practice } : rival], seed), matchId: match.id };
};

/**
 * Plätze eines aufgehobenen Matches, mit der Stärke von heute. Zwischen Aufhören und Weiterspielen kann der Gegner
 * stärker oder schwächer geworden sein, angezeigt und bezahlt wird immer der heutige.
 */
export const seatsToday = (save: Pick<SaveV2, 'career' | 'album'>, { matchId, seats }: Pick<MatchState, 'matchId' | 'seats'>): SeatConfig[] => {
  const match = matchOf(save, matchId);
  const offset = match ? match.opponent.strength - rivalById(match.opponent.baseId).strength : stepByMatch(save.career, matchId)?.offset;
  return offset === undefined ? seats : seats.map((seat) => (seat.kind === 'bot' ? { ...seat, strengthOffset: offset } : seat));
};

export const canStartCup = (career: CareerState): boolean => tierReached(career, 'stadt') && cupMatch(career) === null;

/** In den Palast darf nur, wer Stadtmeister ist. Beide Turniere gleichzeitig gehen nicht. */
export const canStartCrown = (career: CareerState): boolean => career.cupsWon > 0 && cupMatch(career) === null;

export const startCup = (career: CareerState, kind: CupKind = 'stadt'): CareerState =>
  (kind === 'krone' ? canStartCrown : canStartCup)(career)
    ? { ...career, cup: (kind === 'krone' ? createCrown : createCup)(career.seedCounter), seedCounter: career.seedCounter + 1 }
    : career;

/** Gegen die anderen spielen Rex und Kron immer mit voller Stärke, sonst fehlten sie zu oft im Finale. */
const behindTheScenes = (career: CareerState, id: string): number => Math.max(cupOpponentOf(career, id).strength, id === 'rex' || id === 'kron' ? opponentAt(id, 0).strength : 0);

const withResult = (career: CareerState, match: CareerMatch, legs: Legs): CareerState => {
  const { id } = match.opponent;
  const won = legs[0] > legs[1];
  // Ein zweiter Tab kann das Turnier schon weitergespielt haben, dann zählt das Match dort nicht noch einmal.
  const current = match.kind === 'cup' && cupMatch(career)?.id === match.id;
  const cup = current && career.cup ? resolveRound(career.cup, legs, (entrant) => behindTheScenes(career, entrant)) : career.cup;
  const isWon = current && cup?.status === 'won';
  const isCrown = kindOf(cup) === 'krone';
  const next: CareerState = {
    ...career,
    met: { ...career.met, [id]: (career.met[id] ?? 0) + 1 },
    beaten: won ? { ...career.beaten, [id]: (career.beaten[id] ?? 0) + 1 } : career.beaten,
    ...(won && match.kind !== 'card' && { ladder: { ...career.ladder, [id]: ladderWins(career, id) + (match.kind === 'ladder' ? 1 : 0) } }),
    cup,
    cupsWon: career.cupsWon + (isWon && !isCrown ? 1 : 0),
    ...(isWon && isCrown && { crownsWon: (career.crownsWon ?? 0) + 1 })
  };
  return { ...next, tier: tierAfter(next) };
};

// --- Freischaltungen -------------------------------------------------------

export interface Unlock {
  /**
   * `teil:` Anbauteil, `set:` Dart-Set, `outfit:` Nummer im Avatar, `geste:` Jubel des genannten Gegners, `deko:` Einrichtung der Bar.
   * Sets gibt es in der Werkstatt, Outfits und Jubel im Avatar-Editor, Einrichtung bei Kalle an der Theke.
   */
  id: string;
  /** 0 = Belohnung, kommt von selbst dazu. */
  price: number;
  /** Stufe, geschlagener Gegner, `cup` für die Stadtmeisterschaft, `krone` für die Kronenmeisterschaft, `liga` für die Arcade-Liga, `tale` für das Ende der Geschichte, `gast` für die erste Geschichte eines Stammgasts oder `lose` für Lottes Gewinntheke. */
  needs: string;
}

/** Was hier fehlt, ist von Anfang an frei. */
export const UNLOCKS: readonly Unlock[] = [
  { id: 'set:waldlaeufer', price: 150, needs: 'kneipe' },
  { id: 'set:mitternacht', price: 0, needs: 'verein' },
  { id: 'set:drachenglut', price: 340, needs: 'verein' },
  { id: 'set:neonregen', price: 420, needs: 'verein' },
  { id: 'set:haifischbecken', price: 520, needs: 'verein' },
  { id: 'set:nordlicht', price: 0, needs: 'stadt' },
  { id: 'set:bergkristall', price: 750, needs: 'stadt' },
  { id: 'set:federleicht', price: 850, needs: 'stadt' },
  { id: 'set:dampfhammer', price: 1200, needs: 'stadt' },
  { id: 'set:thronfolger', price: 0, needs: 'cup' },
  { id: 'set:pixelpfeil', price: 90, needs: 'kneipe' },
  { id: 'set:zuckerwatte', price: 180, needs: 'kneipe' },
  { id: 'set:gluehwurm', price: 260, needs: 'verein' },
  { id: 'set:muenzfresser', price: 380, needs: 'verein' },
  { id: 'set:highscore', price: 560, needs: 'stadt' },
  { id: 'set:laserlicht', price: 0, needs: 'liga' },
  { id: 'set:klabauter', price: 320, needs: 'kneipe' },
  { id: 'set:lebkuchenherz', price: 460, needs: 'verein' },
  { id: 'set:kronjuwel', price: 0, needs: 'krone' },
  { id: 'set:letzterunde', price: 0, needs: 'tale' },
  { id: 'outfit:1', price: 120, needs: 'kneipe' },
  { id: 'outfit:2', price: 380, needs: 'verein' },
  { id: 'outfit:3', price: 200, needs: 'kneipe' },
  { id: 'outfit:4', price: 650, needs: 'verein' },
  { id: 'outfit:5', price: 280, needs: 'kneipe' },
  { id: 'geste:heinz', price: 60, needs: 'heinz' },
  { id: 'geste:mia', price: 80, needs: 'mia' },
  { id: 'geste:kalle', price: 100, needs: 'kalle' },
  { id: 'geste:bruno', price: 160, needs: 'bruno' },
  { id: 'geste:selma', price: 220, needs: 'selma' },
  { id: 'geste:rex', price: 450, needs: 'cup' },
  { id: 'deko:teppich', price: 120, needs: 'kneipe' },
  { id: 'deko:lichterkette', price: 200, needs: 'kneipe' },
  { id: 'deko:hirsch', price: 320, needs: 'verein' },
  { id: 'deko:hund', price: 600, needs: 'kalle' },
  { id: 'deko:automat', price: 900, needs: 'verein' },
  { id: 'deko:aquarium', price: 1500, needs: 'stadt' },
  { id: 'deko:schild', price: 260, needs: 'kneipe' },
  { id: 'deko:leuchtboden', price: 480, needs: 'verein' },
  { id: 'deko:discokugel', price: 1000, needs: 'verein' },
  { id: 'deko:gurkenglas', price: 0, needs: 'tale' },
  { id: 'deko:urkunde', price: 0, needs: 'tale' },
  { id: 'deko:pinnwand', price: 0, needs: 'gast' },
  ...PARTS.map(({ id, kind }): Unlock => ({ id: partKey(id), price: { tip: 70, shaft: 100, flight: 130 }[kind], needs: 'kneipe' })),
  ...PRIZES.map(({ id }): Unlock => ({ id, price: 0, needs: 'lose' })),
  ...PRINT_IDS.slice(FREE_PRINTS).filter((id) => id !== 'pixel').map((id): Unlock => ({ id: printKey(id), price: 60, needs: 'kneipe' }))
];

export const isAvailable = (career: CareerState, { needs }: Unlock): boolean => {
  if (needs === 'cup') return career.cupsWon > 0;
  if (needs === 'krone') return (career.crownsWon ?? 0) > 0;
  if (needs === 'tale') return isTaleTold(career);
  if (needs === 'gast') return sidesDone(career).length > 0;
  if (needs === 'liga') return leagueWins(career, LEAGUE_FINAL) > 0;
  // Was Lotte gegen Lose tauscht, kommt nie von allein.
  if (needs === 'lose') return false;
  const tier = TIER_IDS.find((id) => id === needs);
  return tier ? tierReached(career, tier) : (career.beaten[needs] ?? 0) > 0;
};

export const isUnlocked = (wallet: SaveV2['wallet'], id: string): boolean =>
  wallet.unlocked.includes(id) || !UNLOCKS.some((unlock) => unlock.id === id);

/** Preis mit dem Rabatt des Spielers. */
export const priceOf = (save: Pick<SaveV2, 'rpg' | 'stats'>, { price }: Unlock): number => priceFor(rpgOf(save), price);

/** Kauf im Laden. `null`, wenn er nicht möglich ist. */
export const buy = (save: Pick<SaveV2, 'career' | 'wallet' | 'rpg' | 'stats'>, id: string): SaveV2['wallet'] | null => {
  const { career, wallet } = save;
  const unlock = UNLOCKS.find((entry) => entry.id === id);
  if (!unlock || isUnlocked(wallet, id) || !isAvailable(career, unlock)) return null;
  const price = priceOf(save, unlock);
  return wallet.coins < price ? null : { coins: wallet.coins - price, unlocked: [...wallet.unlocked, id] };
};

/** Eine Runde für alle: der Platz für Münzen, wenn schon alles gekauft ist. Jede weitere am selben Tag kostet mehr. */
export const PUB_ROUND = { price: 100, more: 50, xp: 40, drills: FULL_PRACTICE } as const;
export interface PubRound {
  price: number;
  /** Erfahrung, solange sie noch etwas bringt. Auf der höchsten Stufe zählen dafür heute mehr Übungen voll. */
  xp: number;
  drills: number;
}
const roundsOn = ({ round }: RpgState, day: string): number => (round?.day === day ? round.count : 0);
export const pubRound = (save: SaveV2, day: string): PubRound => {
  const rpg = rpgOf(save);
  const isTop = playerLevel(rpg).level >= MAX_LEVEL;
  const count = roundsOn(rpg, day);
  const full = PUB_ROUND.price + PUB_ROUND.more * count;
  return { price: count === 0 && hasTalent(rpg, 'spendierhosen') ? full / 2 : full, xp: isTop ? 0 : PUB_ROUND.xp, drills: isTop ? PUB_ROUND.drills : 0 };
};
export const payRound = (save: SaveV2, day: string): SaveV2 => {
  const { price, xp, drills } = pubRound(save, day);
  if (save.wallet.coins < price) return save;
  const rpg = rpgOf(save);
  const today = rpg.practice.day === day ? rpg.practice : { day, count: 0 };
  return {
    ...save,
    wallet: { ...save.wallet, coins: save.wallet.coins - price },
    rpg: { ...rpg, xp: rpg.xp + xp, round: { day, count: roundsOn(rpg, day) + 1 }, ...(drills > 0 && { practice: { ...today, extra: Math.max(today.extra ?? 0, today.count - FULL_PRACTICE) + drills } }) }
  };
};

/** Umlernen bei Kalle: Er dreht den Deckel um, du gibst eine Runde aus. */
export const payRelearn = (save: SaveV2, id: TalentId, day: string): SaveV2 => {
  if (!canRelearn(rpgOf(save), id)) return save;
  const paid = payRound(save, day);
  return paid === save ? save : { ...paid, rpg: relearn(rpgOf(paid), id) };
};

// --- Buchen ----------------------------------------------------------------

const withAchievements = (save: SaveV2, day: string): { save: SaveV2; achievements: string[] } => {
  const achievements = newMedals(save);
  const dated = Object.fromEntries(achievements.map((id) => [id, day]));
  return { save: { ...save, achievements: { ...save.achievements, ...dated } }, achievements };
};

export interface Booking {
  save: SaveV2;
  coins: number;
  dailyDone: boolean;
  xp: number;
  /** Neue Stufe des Spielers und des Dart-Sets, `null` ohne Aufstieg. */
  levelUp: number | null;
  setUp: { set: string; level: number } | null;
  /** Zahlen der Scheibe, die Bronze, Silber oder Gold geworden sind. */
  ranks: RankUp[];
  achievements: string[];
}

/** Überträgt alles seit dem letzten Buchen in den Spielstand, sobald `isDue` es meldet. Danach mit `emptied(rec)` weitermachen. */
export const bookRecord = (save: SaveV2, rec: Recorder): Booking => {
  const { stats, legs, set, fields, goalSteps } = rec.tally;
  const setId = rec.setId ?? dartSetById(save.owner.dart.barrelId).id;
  const rpg = rpgOf(save);
  const old = save.daily;
  const daily = old && old.day === rec.day && old.goalId === rec.goalId ? addProgress(old, goalSteps) : old;
  const dailyDone = daily !== null && daily.done && !old?.done;
  const feats = Math.round(rec.tally.coins * (hasTalent(rpg, 'rampensau') ? 1.5 : 1)) + rec.luck * set.legs;
  const fieldBook: FieldBook = isEmptyFields(fields) ? { ...save.fields } : { ...save.fields, [rec.board.id]: mergeFields(save.fields?.[rec.board.id], fields) };
  const ranks = rankUps(allFields(save.fields), allFields(fieldBook));
  const coins = feats + rankCoins(ranks) + (dailyDone ? dailyCoins(rpg) : 0);
  const matches = Object.values(stats.perMode).reduce((sum, { played, won }) => sum + XP.match * played + XP.win * won, 0);
  const grown: RpgState = { ...rpg, xp: rpg.xp + set.darts + matches + XP.feat * set.count180 + rankXp(ranks) + (dailyDone ? XP.daily : 0) };
  const merged = mergeSetStats(save.setStats?.[setId] ?? emptySetStats(), set);
  const [before, after] = [setLevel(save.setStats?.[setId]).level, setLevel(merged).level];
  const booked: SaveV2 = {
    ...save,
    stats: addStats(save.stats, stats),
    setStats: { ...save.setStats, [setId]: merged },
    fields: fieldBook,
    chronicle: withTally(chronicleOf(save), rec.day, rec.tally),
    rpg: grown,
    tuningLog: [...save.tuningLog, ...legs].slice(-LOG_LENGTH),
    wallet: { ...save.wallet, coins: save.wallet.coins + coins },
    daily
  };
  const { level } = playerLevel(grown);
  return { ...withAchievements(booked, rec.day), coins, dailyDone, ranks, xp: grown.xp - rpg.xp, levelUp: level > playerLevel(rpg).level ? level : null, setUp: after > before ? { set: setId, level: after } : null };
};

export interface CareerBooking {
  save: SaveV2;
  won: boolean;
  /** Es war ein Match des Turniers. */
  inCup: boolean;
  coins: number;
  /** Davon für Hausregeln. */
  house?: number;
  /** Belohnungen, die ohne Kauf dazukommen. */
  unlocked: string[];
  tierUp: TierId | null;
  /** Welches Turnier damit gewonnen ist. */
  cupWon: CupKind | null;
  achievements: string[];
  /** Es war ein Spieltag der Liga, am letzten mit dem Ergebnis der Saison. */
  season?: { day: number; end: SeasonEnd | null };
  /** Es war ein Duellabend. */
  feud?: FeudResult;
  /** Wer nach diesem Match herausfordert. */
  asks?: string;
  /** Es war ein Match der Geschichte, `done` das damit fertige Kapitel. */
  tale?: { done: Chapter | null };
}

const prizes = (career: CareerState, { unlocked }: SaveV2['wallet']): string[] =>
  UNLOCKS.filter((entry) => entry.price === 0 && isAvailable(career, entry) && !unlocked.includes(entry.id)).map(({ id }) => id);

/** Eine Szene ist zu Ende: weiter in der Geschichte, samt allem, was es dafür gibt. */
export const bookScene = (save: SaveV2, id: string, result: SceneResult, day?: string): SceneBooking | null => {
  const next = withScene(save.career, id, result);
  if (!next) return null;
  const career = day ? onDay(next.career, day) : next.career;
  const { done } = next;
  const gifts = UNLOCKS.filter(({ needs }) => needs === 'tale').map(({ id }) => id);
  const unlocked = done ? prizes(career, save.wallet).filter((id) => gifts.includes(id)) : [];
  return { save: { ...save, career, wallet: { coins: save.wallet.coins + (done?.coins ?? 0), unlocked: [...save.wallet.unlocked, ...unlocked] } }, done, unlocked };
};
export interface SceneBooking {
  save: SaveV2;
  /** Das Kapitel, das damit fertig ist. */
  done: Chapter | null;
  unlocked: string[];
}

export interface SideBooking {
  save: SaveV2;
  /** Gesetzt, wenn die Geschichte damit zu Ende ist. `gift` ist, was neu dazukam. */
  end: { coins: number; gifts: string[] } | null;
}
/** Eine Szene eines Stammgasts ist zu Ende. Zum Schluss gibt es ein Andenken, den Jubel und beim ersten Mal die Pinnwand. */
export const bookSide = (save: SaveV2, side: SideId, scene: string): SideBooking | null => {
  const next = withSideScene(save, side, scene);
  if (!next) return null;
  const { career } = next;
  if (!next.done) return { save: { ...save, career }, end: null };
  const gifts = ['deko:pinnwand', `geste:${side}`].filter((id) => !save.wallet.unlocked.includes(id));
  // Wer den Jubel schon hat, bekommt stattdessen Münzen.
  const coins = SIDE_COINS.done + (save.wallet.unlocked.includes(`geste:${side}`) ? SIDE_COINS.instead : 0);
  return { save: { ...save, career, wallet: { coins: save.wallet.coins + coins, unlocked: [...save.wallet.unlocked, ...gifts] } }, end: { coins, gifts } };
};

/** Nach einem Match der Arcade-Liga. `null`, wenn es schon entschieden ist. */
const bookLeague = (save: SaveV2, matchId: string, won: boolean, day: string): CareerBooking | null => {
  const step = stepByMatch(save.career, matchId);
  if (!step) return null;
  const career = won ? withLeagueWin(save.career, step) : save.career;
  const coins = won ? leagueWinCoins(save, save.career, step) : COINS.loss;
  const unlocked = prizes(career, save.wallet);
  const album = withMeeting(albumOf(save), step.rivalId, won);
  const booked: SaveV2 = { ...save, album, career, wallet: { coins: save.wallet.coins + coins, unlocked: [...save.wallet.unlocked, ...unlocked] } };
  return { ...withAchievements(booked, day), won, inCup: false, coins, unlocked, tierUp: null, cupWon: null };
};

/** Nach einem zu Ende gespielten Karriere-Match, `legs` mit den eigenen zuerst. Eine Niederlage nimmt nie etwas weg. */
export const bookMatch = (save: SaveV2, match: CareerMatch, legs: Legs, day: string): CareerBooking => {
  const career = passed(withResult(save.career, match, legs));
  const won = legs[0] > legs[1];
  const cupWon = career.cupsWon > save.career.cupsWon ? 'stadt' : (career.crownsWon ?? 0) > (save.career.crownsWon ?? 0) ? 'krone' : null;
  const coins = (won ? matchCoins(save, match) : COINS.loss) + (cupWon ? cupCoins(save, cupWon) : 0);
  const unlocked = prizes(career, save.wallet);
  const met = withMeeting(albumOf(save), match.opponent.id, won);
  const booked: SaveV2 = {
    ...save,
    album: cupWon && met.last ? { ...met, last: { ...met.last, cup: cupWon === 'krone' ? 'krone' : true } } : met,
    career,
    wallet: { coins: save.wallet.coins + coins, unlocked: [...save.wallet.unlocked, ...unlocked] }
  };
  return { ...withAchievements(booked, day), won, inCup: match.kind === 'cup', coins, unlocked, tierUp: career.tier === save.career.tier ? null : career.tier, cupWon };
};

/** Ein Spieltag der Liga. Er macht niemanden in der Leiter stärker. */
const bookSeason = (save: SaveV2, match: CareerMatch, legs: Legs, day: string): CareerBooking => {
  const won = legs[0] > legs[1];
  const { career: played, end } = withSeasonDay(save.career, legs);
  const career = withClose(passed(played), match.opponent.id, legs);
  const asks = career.feud?.ask !== save.career.feud?.ask ? career.feud?.ask : undefined;
  const coins = (won ? matchCoins(save, match) : COINS.loss) + (end?.coins ?? 0);
  const booked: SaveV2 = { ...save, career, album: withMeeting(albumOf(save), match.opponent.id, won), wallet: { ...save.wallet, coins: save.wallet.coins + coins } };
  return { ...withAchievements(booked, day), won, inCup: false, coins, unlocked: [], tierUp: null, cupWon: null, season: { day: save.career.season?.results.length ?? 0, end }, ...(asks && { asks }) };
};

/** Ein Abend gegen den Erzrivalen. Wie die Liga macht er in der Leiter niemanden stärker. */
const bookFeud = (save: SaveV2, match: CareerMatch, legs: Legs, day: string): CareerBooking | null => {
  const won = legs[0] > legs[1];
  const next = withEvening(save.career, won);
  if (!next) return null;
  const { career, result } = next;
  const coins = (won ? matchCoins(save, match) : COINS.loss) + (result.end?.coins ?? 0);
  const booked: SaveV2 = { ...save, career, album: withMeeting(albumOf(save), match.opponent.id, won), wallet: { ...save.wallet, coins: save.wallet.coins + coins } };
  return { ...withAchievements(booked, day), won, inCup: false, coins, unlocked: [], tierUp: null, cupWon: null, feud: result };
};

/** Ein Match der Geschichte. Die Leiter bleibt davon unberührt, eine Niederlage kostet nur Zeit. */
const bookTale = (save: SaveV2, match: CareerMatch, legs: Legs, day: string): CareerBooking => {
  const won = legs[0] > legs[1];
  const { career, done } = match.side ? { career: withSideMatch(passed(save.career), match.side, won), done: null } : withTaleMatch(passed(save.career), won);
  const coins = (won ? matchCoins(save, match) : COINS.loss) + (done?.coins ?? 0);
  const booked: SaveV2 = { ...save, career, album: withMeeting(albumOf(save), match.opponent.id, won), wallet: { ...save.wallet, coins: save.wallet.coins + coins } };
  return { ...withAchievements(booked, day), won, inCup: false, coins, unlocked: [], tierUp: null, cupWon: null, tale: { done } };
};

/** Revanche von einer Karte: Lohn und Bilanz, aber kein Aufstieg in der Karriere. */
const bookCard = (save: SaveV2, matchId: string, won: boolean, day: string): CareerBooking | null => {
  const match = cardById(save, matchId);
  if (!match) return null;
  const { opponent, stage } = match;
  const coins = won ? cardCoins(save, opponent.id, stage) : COINS.loss;
  const booked: SaveV2 = { ...save, album: withMeeting(albumOf(save), opponent.id, won, stage, true), wallet: { ...save.wallet, coins: save.wallet.coins + coins } };
  return { ...withAchievements(booked, day), won, inCup: false, coins, unlocked: [], tierUp: null, cupWon: null };
};

/** Wie `bookMatch`, aber nur solange das Match offen ist. So zahlt derselbe Sieg auch mit zwei Tabs nur einmal. */
export const bookById = (save: SaveV2, matchId: string, legs: Legs, day: string, house: readonly HouseId[] = []): CareerBooking | null => {
  if (isCardId(matchId)) return bookCard(save, matchId, legs[0] > legs[1], day);
  if (isLeagueId(matchId)) return bookLeague(save, matchId, legs[0] > legs[1], day);
  const match = matchById(save.career, matchId);
  const booking = match && (match.kind === 'tale' ? bookTale : match.kind === 'season' ? bookSeason : match.kind === 'feud' ? bookFeud : bookMatch)(save, match, legs, day);
  if (!booking?.won || house.length === 0) return booking;
  const extra = houseCoins(house, matchCoins(save, match as CareerMatch));
  return { ...booking, house: extra, coins: booking.coins + extra, save: { ...booking.save, wallet: { ...booking.save.wallet, coins: booking.save.wallet.coins + extra } } };
};

/**
 * Verworfenes Match in Turnier, Liga oder Duell: Es zählt als Niederlage. Münzen gibt es dafür keine, sonst wäre Aufgeben der schnellste Weg dazu.
 * `null`, wenn die Kennung zu keinem solchen offenen Match gehört. `end` ist das Ergebnis der Saison, falls es ihr letzter Spieltag war, `feud` das der Serie.
 */
export const forfeit = (save: SaveV2, matchId: string, ownLegs: number): { save: SaveV2; end: SeasonEnd | null; feud?: FeudResult } | null => {
  const match = matchById(save.career, matchId);
  if (match?.kind === 'feud') {
    const next = withEvening(save.career, false);
    return next && { save: { ...save, career: next.career }, end: null, feud: next.result };
  }
  if (match?.kind !== 'cup' && match?.kind !== 'season') return null;
  const { legsToWin } = match.format;
  const legs: Legs = [Math.min(ownLegs, legsToWin - 1), legsToWin];
  if (match.kind === 'cup') return { save: { ...save, career: withResult(save.career, match, legs) }, end: null };
  const { career, end } = withSeasonDay(save.career, legs);
  return { save: { ...save, career, wallet: { ...save.wallet, coins: save.wallet.coins + (end?.coins ?? 0) } }, end };
};

/** Vor jedem Match und beim Öffnen des Menüs, nie während eines Matches. */
export const withDaily = (save: SaveV2, day: string): SaveV2 => {
  const daily = dailyFor(save.daily, day);
  // Geht die Uhr nach, bleibt das alte Tagesziel. Dann hat auch kein neuer Abend begonnen.
  return { ...save, daily, career: daily === save.daily ? save.career : nextEvening(save.career) };
};
