import { rivalById } from '../ai/roster';
import { arcadeModeFormat, botSeat, matchConfig } from '../flow/matchSetup';
import type { MatchConfig, SeatConfig } from '../flow/matchFlow';
import type { ArcadeModeId, MatchFormat } from '../flow/modeEngine';
import type { CareerState } from '../save/schema';

export const MACHINE = 'dartomat';

export interface LeagueStep {
  id: string;
  rivalId: string;
  mode: ArcadeModeId;
  /** Abstand zur Grundstärke der Figur. */
  offset: number;
  stage?: MatchFormat['stage'];
}

/** Die Arcade-Liga: sechs Gegner in ihrem Lieblingsspiel, danach der Automat selbst in drei Stufen. */
export const LEAGUE: readonly LeagueStep[] = [
  { id: 'heinz', rivalId: 'heinz', mode: 'split', offset: 0 },
  { id: 'mia', rivalId: 'mia', mode: 'runner', offset: 0 },
  { id: 'kalle', rivalId: 'kalle', mode: 'highscore', offset: 0 },
  { id: 'bruno', rivalId: 'bruno', mode: 'jackpot', offset: 0 },
  { id: 'selma', rivalId: 'selma', mode: 'memory', offset: 0 },
  { id: 'lotte', rivalId: 'lotte', mode: 'territory', offset: -8 },
  { id: 'automat1', rivalId: MACHINE, mode: 'boss', offset: -10, stage: 1 },
  { id: 'automat2', rivalId: MACHINE, mode: 'boss', offset: 0, stage: 2 },
  { id: 'automat3', rivalId: MACHINE, mode: 'boss', offset: 10, stage: 3 }
];

/** Mit diesem Sieg ist die Liga gewonnen. */
export const LEAGUE_FINAL = 'automat1';
const PRIZE: Record<string, number> = { automat1: 200, automat2: 150, automat3: 250 };
const PREFIX = 'liga:';

export const leagueWins = ({ league }: CareerState, id: string): number => league?.[id] ?? 0;

/** Wer als Nächstes dran ist, `null` nach dem letzten Sieg. */
export const nextStep = (career: CareerState): LeagueStep | null => LEAGUE.find(({ id }) => leagueWins(career, id) === 0) ?? null;

/** Antreten darf man gegen alle Besiegten und gegen den Nächsten. */
export const isOpenStep = (career: CareerState, step: LeagueStep): boolean => leagueWins(career, step.id) > 0 || nextStep(career)?.id === step.id;

export const isLeagueId = (matchId: string): boolean => matchId.startsWith(PREFIX);

/** Die Zahl der Siege gehört zur Kennung. So zahlt derselbe Sieg auch mit zwei Tabs nur einmal. */
const idOf = (career: CareerState, { id }: LeagueStep): string => `${PREFIX}${id}:${leagueWins(career, id)}`;

/** `null` für freie Spiele und für alles, was schon entschieden ist. */
/** Schritt zu einer Kennung, auch wenn das Match schon entschieden ist. */
export const stepOf = (matchId: string): LeagueStep | undefined => LEAGUE.find(({ id }) => id === matchId.split(':')[1]);

export const stepByMatch = (career: CareerState, matchId: string): LeagueStep | null =>
  LEAGUE.find((step) => idOf(career, step) === matchId && isOpenStep(career, step)) ?? null;

export const leagueStrength = ({ rivalId, offset }: LeagueStep): number => rivalById(rivalId).strength + offset;

export const leagueConfig = (career: CareerState, step: LeagueStep, owner: SeatConfig, seed: number): MatchConfig => {
  const format: MatchFormat = { ...arcadeModeFormat(step.mode), ...(step.stage && { stage: step.stage }) };
  return { ...matchConfig(format, [owner, botSeat(rivalById(step.rivalId).name, step.rivalId, step.offset)], seed), matchId: idOf(career, step) };
};

/** Der erste Sieg zahlt voll, jeder weitere ein Drittel. */
export const leagueCoins = (career: CareerState, step: LeagueStep): number =>
  leagueWins(career, step.id) > 0 ? Math.round((10 + leagueStrength(step)) / 3) : 10 + leagueStrength(step) + (PRIZE[step.id] ?? 0);

export const withLeagueWin = (career: CareerState, { id }: LeagueStep): CareerState => ({ ...career, league: { ...career.league, [id]: leagueWins(career, id) + 1 } });
