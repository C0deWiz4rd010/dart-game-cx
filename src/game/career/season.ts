import { x01Format } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import { playerLevel, rpgOf } from '../rpg/player';
import { createRng, hashInts } from '../rules/rng';
import type { CareerState, SaveV2, SeasonState } from '../save/schema';
import { PLAYER, shuffled, simulateLegs, type Legs } from './cup';
import { opponentAt, type Opponent } from './ladder';

export type Division = SeasonState['division'];
export const DAYS = 7;
/** So viele steigen auf. Absteigen kann niemand. */
export const RISERS = 2;
/** Ab dieser Stufe steht die Liga auch ohne Turnier offen, sonst sähe sie manch einer nie. */
export const SEASON_LEVEL = 15;

interface DivisionSpec {
  /** Wer immer dabei ist. */
  regulars: readonly string[];
  /** Aus diesen werden die übrigen Plätze gelost. */
  pool: readonly string[];
  /** So viel stärker als beim ersten Treffen treten alle hier an. */
  growth: number;
  format: MatchFormat;
  /** Leute von auswärts. Sie losen erst in Saisons mit, die mit ihnen begonnen haben. */
  away: readonly string[];
}

export const DIVISIONS: Record<Division, DivisionSpec> = {
  0: { regulars: [], pool: ['heinz', 'mia', 'kalle', 'paul', 'jule', 'uwe', 'bruno', 'joerg'], growth: 0, format: x01Format(301, 'double', 2), away: ['willi', 'pia'] },
  1: { regulars: ['selma'], pool: ['kalle', 'paul', 'jule', 'uwe', 'bruno', 'joerg', 'gerda'], growth: 6, format: x01Format(301, 'double', 2), away: ['willi', 'pia', 'enno'] },
  2: { regulars: ['selma', 'rex'], pool: ['jule', 'uwe', 'bruno', 'joerg', 'gerda', 'ronny'], growth: 11, format: x01Format(501, 'double', 2), away: ['enno', 'violetta'] }
};
/** Je Meistertitel in der Oberliga legen dort alle zu. Es steht vor dem Match auf der Karte. */
const PER_TITLE = 2;
const MOST_GROWN = 10;
/** Rex ist schon stark genug, und niemand wird unschlagbar. */
const STRONGEST = 78;

/** Was an der Saison besonders ist. Sie kommen der Reihe nach, so weiß man, was wartet. */
export const TWISTS = ['finale', 'doppelIn', 'automat', 'blitz', 'fair', 'lang'] as const;
export type Twist = (typeof TWISTS)[number];
export const twistAt = (no: number): Twist => TWISTS[no % TWISTS.length];

export const seasonFormat = ({ division, no }: Pick<SeasonState, 'division' | 'no'>): MatchFormat => {
  const { format } = DIVISIONS[division];
  const twist = twistAt(no);
  return {
    ...format,
    ...(twist === 'doppelIn' && { start: 301 as const, in: 'double' as const }),
    ...(twist === 'automat' && { board: 'soft' as const }),
    ...(twist === 'blitz' && { legsToWin: 1 }),
    ...(twist === 'fair' && { fair: true as const }),
    ...(twist === 'lang' && { start: 301 as const, legsToWin: 3 })
  };
};

/** Punkte für einen Sieg an diesem Spieltag. */
export const pointsAt = ({ no }: Pick<SeasonState, 'no'>, day: number): number => (twistAt(no) === 'finale' && day === DAYS - 1 ? 4 : 2);

/** Gegner in der Liga, mit der Stärke dieser Klasse. */
export const seasonOpponent = ({ division, grown }: Pick<SeasonState, 'division' | 'grown'>, id: string): Opponent => {
  const base = opponentAt(id, 0);
  const strength = Math.max(base.strength, Math.min(base.strength + DIVISIONS[division].growth + grown, STRONGEST));
  return { ...base, strength, growth: strength - base.strength };
};

/** Gegner in der Reihenfolge der Spieltage. Der Stärkste kommt zuletzt. */
export const fixtures = (season: Pick<SeasonState, 'seed' | 'division' | 'grown' | 'away'>): string[] => {
  const rng = createRng(hashInts(season.seed, 71));
  const { regulars, pool, away } = DIVISIONS[season.division];
  // Einer von auswärts ist immer dabei, die übrigen Plätze werden gelost.
  const visitor = season.away ? shuffled(away, rng).slice(0, 1) : [];
  const fixed = [...regulars, ...visitor];
  const others = season.away ? [...pool, ...away.filter((id) => !visitor.includes(id))] : pool;
  const field = shuffled([...fixed, ...shuffled(others, rng).slice(0, DAYS - fixed.length)], rng);
  const best = field.reduce((a, b) => (seasonOpponent(season, b).strength > seasonOpponent(season, a).strength ? b : a));
  return [...field.filter((id) => id !== best), best];
};

export interface Fixture {
  a: string;
  b: string;
  legs: Legs;
}

/** Alle Begegnungen eines gespielten Tages, die eigene zuerst. Die anderen folgen fest aus der Saison, gespeichert werden sie nicht. */
export const dayResults = (season: SeasonState, day: number): Fixture[] => {
  const field = fixtures(season);
  const { legsToWin } = seasonFormat(season);
  const strength = (id: string): number => seasonOpponent(season, id).strength;
  return [
    { a: PLAYER, b: field[day], legs: season.results[day] },
    ...[1, 2, 3].map((k) => {
      const [a, b] = [field[(day + k) % DAYS], field[(day - k + DAYS) % DAYS]];
      return { a, b, legs: simulateLegs(strength(a), strength(b), legsToWin, createRng(hashInts(season.seed, 73, day, k))) };
    })
  ];
};

export interface Standing {
  id: string;
  played: number;
  won: number;
  /** Gewonnene minus verlorene Legs. */
  diff: number;
  points: number;
}

/** Tabelle nach allen gespielten Tagen. Bei Gleichstand zählen die Legs, danach steht der Spieler vorn. */
export const tableOf = (season: SeasonState): Standing[] => {
  const rows = new Map([PLAYER, ...fixtures(season)].map((id): [string, Standing] => [id, { id, played: 0, won: 0, diff: 0, points: 0 }]));
  season.results.forEach((_, day) => dayResults(season, day).forEach(({ a, b, legs }) => [[a, 0], [b, 1]].forEach(([id, seat]) => {
    const row = rows.get(id as string);
    if (!row) return;
    const diff = legs[seat as number] - legs[1 - (seat as number)];
    row.played += 1;
    row.diff += diff;
    row.won += diff > 0 ? 1 : 0;
    row.points += diff > 0 ? pointsAt(season, day) : 0;
  })));
  return [...rows.values()].sort((x, y) => y.points - x.points || y.diff - x.diff);
};

export const placeOf = (season: SeasonState): number => tableOf(season).findIndex(({ id }) => id === PLAYER) + 1;
export const isOver = ({ results }: SeasonState): boolean => results.length >= DAYS;

const PREFIX = 'saison:';
export const isSeasonId = (matchId: string): boolean => matchId.startsWith(PREFIX);

export interface SeasonMatch {
  id: string;
  kind: 'season';
  opponent: Opponent;
  format: MatchFormat;
}

/** Der nächste Spieltag, `null` ohne laufende Saison. */
export const seasonMatch = ({ season }: Pick<CareerState, 'season'>): SeasonMatch | null => {
  if (!season || isOver(season)) return null;
  const day = season.results.length;
  return { id: `${PREFIX}${season.seed}:${day}`, kind: 'season', opponent: seasonOpponent(season, fixtures(season)[day]), format: seasonFormat(season) };
};

export type Away = 'hafen' | 'zelt';
/** Wer draußen zu Hause ist, empfängt auch dort. */
const HOMES: Readonly<Record<string, Away>> = { enno: 'hafen', pia: 'hafen', willi: 'zelt', violetta: 'zelt' };
/** Gegen alle anderen geht es an diesen Spieltagen hinaus. */
const TRIPS: Readonly<Record<number, Away>> = { 1: 'hafen', 3: 'hafen', 5: 'zelt' };

/** Wo ein Spieltag auswärts stattfindet, `null` zu Hause. Am Automaten bleibt die Liga in der Spielhalle. */
export const awayAt = ({ id, opponent, format }: Pick<SeasonMatch, 'id' | 'opponent' | 'format'>): Away | null =>
  format.board === 'soft' ? null : (HOMES[opponent.baseId] ?? TRIPS[Number(id.split(':')[2])] ?? null);

/** Nach dem ersten gespielten Turnier oder ab Stufe 15. Wer schon eine Saison hat, behält die Liga. */
export const isSeasonOpen = (save: Pick<SaveV2, 'career' | 'rpg' | 'stats'>): boolean => {
  const { season, cup, cupsWon, seedCounter } = save.career;
  // Vor der ersten Saison zählt `seedCounter` nur Turniere. Läuft schon das zweite, ist das erste vorbei.
  return season !== undefined || cupsWon > 0 || (cup !== null && (cup.status !== 'running' || seedCounter > 1)) || playerLevel(rpgOf(save)).level >= SEASON_LEVEL;
};
export const canStartSeason = (save: Pick<SaveV2, 'career' | 'rpg' | 'stats'>): boolean => isSeasonOpen(save) && seasonMatch(save.career) === null;

/** Klasse der nächsten Saison. */
export const nextDivision = (season: SeasonState | undefined): Division =>
  !season ? 0 : isOver(season) && placeOf(season) <= RISERS ? (Math.min(season.division + 1, 2) as Division) : season.division;

export const startSeason = (career: CareerState): CareerState => {
  const { season, seedCounter } = career;
  if (season && !isOver(season)) return career;
  const titles = season?.titles ?? [0, 0, 0];
  const division = nextDivision(season);
  return {
    ...career,
    seedCounter: seedCounter + 1,
    season: { seed: seedCounter, no: season ? season.no + 1 : 0, division, grown: division === 2 ? Math.min(titles[2] * PER_TITLE, MOST_GROWN) : 0, results: [], titles, fame: season?.fame ?? 0, away: true }
  };
};

const PRIZE = [200, 100, 50] as const;
const FAME = [6, 4, 3, 2, 1, 1, 1, 1] as const;

export interface SeasonEnd {
  division: Division;
  place: number;
  up: boolean;
  coins: number;
  fame: number;
}

/** Trägt den Spieltag ein. Nach dem letzten kommen Titel und Ruhm dazu. */
export const withSeasonDay = (career: CareerState, legs: Legs): { career: CareerState; end: SeasonEnd | null } => {
  const { season } = career;
  if (!season || isOver(season)) return { career, end: null };
  const played: SeasonState = { ...season, results: [...season.results, [legs[0], legs[1]]] };
  if (!isOver(played)) return { career: { ...career, season: played }, end: null };
  const { division } = played;
  const place = placeOf(played);
  const end: SeasonEnd = { division, place, up: place <= RISERS && division < 2, coins: Math.round((PRIZE[place - 1] ?? 0) * (1 + division / 2)), fame: FAME[place - 1] + 2 * division };
  const titles = played.titles.map((n, i) => n + (place === 1 && i === division ? 1 : 0)) as SeasonState['titles'];
  return { career: { ...career, season: { ...played, titles, fame: played.fame + end.fame } }, end };
};

/** Liest eine Saison. Passt etwas nicht zusammen, beginnt die Liga von vorn, Titel und Ruhm bleiben. */
export const parseSeason = (value: unknown, count: (value: unknown) => number): SeasonState | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const list = (entry: unknown): unknown[] => (Array.isArray(entry) ? entry : []);
  const division = Math.min(count(raw.division), 2) as Division;
  const no = count(raw.no);
  const { legsToWin } = seasonFormat({ division, no });
  const results = list(raw.results).slice(0, DAYS).map((entry): [number, number] => [count(list(entry)[0]), count(list(entry)[1])]);
  const isSound = results.every(([a, b]) => a !== b && Math.max(a, b) === legsToWin);
  const [a, b, c] = list(raw.titles).map(count);
  return { seed: count(raw.seed), no, division, grown: Math.min(count(raw.grown), MOST_GROWN), results: isSound ? results : [], titles: [a ?? 0, b ?? 0, c ?? 0], fame: count(raw.fame), ...(raw.away === true && { away: true as const }) };
};

