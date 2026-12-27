import type { MatchState } from '../flow/matchFlow';
import { arcadeModeFormat, COUNT_UP_FORMAT, engineFor } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import { createRng, hashInts } from '../rules/rng';
import type { SaveV2 } from '../save/schema';

/** Eine Aufgabe am Automaten, allein und unter gleichen Bedingungen. `goals` für Bronze, Silber und Gold. */
export interface WeeklyTask {
  id: string;
  format: MatchFormat;
  goals: readonly [number, number, number];
}

export type Tier = 0 | 1 | 2 | 3;

export interface WeeklyState {
  /** Kalenderwoche, etwa `2026-W52`. */
  week: string;
  best: number;
  /** Schon bezahlte Stufe. */
  tier: Tier;
}

const soft = (format: MatchFormat): MatchFormat => ({ ...format, board: 'soft', fair: true });

/** Die Ziele sind mit `tools/balance/weekly.mjs` gemessen. */
export const WEEKLY: readonly WeeklyTask[] = [
  { id: 'countup', format: soft(COUNT_UP_FORMAT), goals: [350, 480, 620] },
  { id: 'shanghai', format: soft(arcadeModeFormat('shanghai')), goals: [35, 70, 95] },
  { id: 'split', format: soft(arcadeModeFormat('split')), goals: [50, 260, 460] },
  { id: 'highscore', format: soft(arcadeModeFormat('highscore')), goals: [180, 250, 330] },
  { id: 'runner', format: soft(arcadeModeFormat('runner')), goals: [260, 480, 630] },
  { id: 'memory', format: soft(arcadeModeFormat('memory')), goals: [150, 300, 400] },
  { id: 'jackpot', format: soft(arcadeModeFormat('jackpot')), goals: [400, 950, 1450] },
  { id: 'lucky', format: soft(arcadeModeFormat('lucky')), goals: [550, 920, 1250] }
];
/** Münzen je Stufe. Wer gleich Gold holt, bekommt alle drei. */
export const WEEKLY_COINS = [40, 60, 100] as const;

const DAY_MS = 86_400_000;

/** Kalenderwoche nach ISO, damit überall dieselbe gilt. `day` als `JJJJ-MM-TT`. */
export const weekOf = (day: string): string => {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Die Woche gehört zu dem Jahr, in dem ihr Donnerstag liegt.
  const thursday = new Date(date.getTime() + (3 - ((date.getUTCDay() + 6) % 7)) * DAY_MS);
  const year = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * DAY_MS));
  return `${year}-W${String(week).padStart(2, '0')}`;
};

const chars = (text: string): number[] => [...text].map((char) => char.charCodeAt(0));

/** Aufeinanderfolgende Wochen bekommen nie dieselbe Aufgabe, denn jede Runde durch alle wird nur gemischt. */
export const taskOf = (week: string): WeeklyTask => {
  const [year, number] = week.split('-W').map(Number);
  const at = year * 53 + number;
  const order = (round: number): WeeklyTask[] => {
    const rng = createRng(hashInts(round, 4711));
    return [...WEEKLY].map((task) => ({ task, roll: rng.next() })).sort((a, b) => a.roll - b.roll).map(({ task }) => task);
  };
  const round = Math.floor(at / WEEKLY.length);
  const tasks = order(round);
  // An der Naht zwischen zwei Runden tauscht der erste den Platz, wenn er sich sonst wiederholt.
  if (order(round - 1)[WEEKLY.length - 1] === tasks[0]) [tasks[0], tasks[1]] = [tasks[1], tasks[0]];
  return tasks[at % WEEKLY.length];
};

/** Für alle gleich, auch was der Automat würfelt. */
export const weeklySeed = (week: string): number => hashInts(...chars(week));

const PREFIX = 'woche:';
export const weeklyMatchId = (week: string): string => `${PREFIX}${week}`;
export const isWeeklyId = (matchId: string): boolean => matchId.startsWith(PREFIX);

/** Montag dieser Woche in Tagen seit 1970. Der 4. Januar liegt immer in der ersten Woche. */
const mondayOf = (week: string): number => {
  const [year, number] = week.split('-W').map(Number);
  const fourth = Date.UTC(year, 0, 4) / DAY_MS;
  return fourth - ((new Date(fourth * DAY_MS).getUTCDay() + 6) % 7) + (number - 1) * 7;
};

/** Eine zurückgestellte Uhr holt keine alte Woche zurück. Eine gespeicherte Woche in ferner Zukunft kam von einer falsch gestellten Uhr und gilt nicht. */
export const weeklyOf = ({ weekly }: Pick<SaveV2, 'weekly'>, week: string): WeeklyState => {
  const ahead = weekly ? mondayOf(weekly.week) - mondayOf(week) : -1;
  return weekly && ahead >= 0 && ahead <= 7 ? weekly : { week, best: 0, tier: 0 };
};

export const tierOf = ({ goals }: WeeklyTask, score: number): Tier => goals.filter((goal) => score >= goal).length as Tier;

export interface WeeklyResult {
  weekly: WeeklyState;
  /** Punkte dieses Versuchs. */
  score: number;
  coins: number;
  /** Neu erreichte Stufe, sonst 0. */
  tier: Tier;
}

/** Nach einem Versuch, `now` ist die laufende Woche. `null`, wenn es keiner war oder die Woche längst vorbei ist. */
export const bookWeekly = (save: Pick<SaveV2, 'weekly'>, { matchId, format, mode }: MatchState, now = matchId.slice(PREFIX.length)): WeeklyResult | null => {
  if (!isWeeklyId(matchId)) return null;
  const week = matchId.slice(PREFIX.length);
  // Was weit in der Zukunft liegt, zählt nicht. Sonst sperrte eine falsch gestellte Uhr die Aufgabe für Jahre.
  const held = save.weekly && mondayOf(save.weekly.week) - mondayOf(now) <= 7 ? save.weekly : undefined;
  if (held && held.week > week) return null;
  const old = held?.week === week ? held : { week, best: 0, tier: 0 as Tier };
  const score = engineFor(format.mode).score?.(mode, 0) ?? 0;
  const tier = Math.max(tierOf(taskOf(week), score), old.tier) as Tier;
  const coins = WEEKLY_COINS.slice(old.tier, tier).reduce((sum, value) => sum + value, 0);
  return { weekly: { week, best: Math.max(old.best, score), tier }, score, coins, tier: tier > old.tier ? tier : 0 };
};

export const parseWeekly = (value: unknown): WeeklyState | undefined => {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  if (typeof raw.week !== 'string' || !/^\d{4}-W\d{2}$/.test(raw.week)) return undefined;
  const best = typeof raw.best === 'number' && Number.isFinite(raw.best) ? Math.max(Math.round(raw.best), 0) : 0;
  return { week: raw.week, best, tier: ([1, 2, 3] as const).find((n) => n === raw.tier) ?? 0 };
};
