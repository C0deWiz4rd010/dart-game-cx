import { UNLOCKS, isAvailable, isUnlocked } from '../career/career';
import type { FlowEffect, MatchState } from '../flow/matchFlow';
import { isShut, type X01State } from '../flow/modes/x01Mode';
import { planRoute, restOf } from '../flow/rest';
import { bestRoute, canFinish, outOf } from '../rules/checkout';
import { fieldById, type FieldId } from '../rules/board';
import { createRng, hashInts } from '../rules/rng';
import type { SaveV2 } from '../save/schema';

/** Ein Gast wettet dagegen, dass man dieses Finish schafft. Verlieren kostet nie etwas. */
export type BetPrize = { coins: number } | { good: string };
export interface Bet {
  from: string;
  /** Doppel, mit dem das Leg enden muss. `null` heißt: noch in dieser Aufnahme, egal wie. */
  field: FieldId | null;
  rest: number;
  prize: BetPrize;
  /** Hier gilt sie. */
  match: string;
  unit: number;
  visit: number;
}
export interface BetState {
  day: string;
  /** Heute angebotene Wetten. */
  n: number;
  won: number;
  /** In diesem Match gab es schon eine. */
  last: string;
  open?: Bet;
}

export const BETS_PER_DAY = 3;
/** Nach so vielen gewonnenen Wetten gibt es das Wettband. */
export const BET_BAND_WINS = 3;
/** So oft kommt jemand, wenn man vor einer Aufnahme ausmachen kann. */
const CHANCE = 0.22;
const COINS = { 1: 20, 2: 40, 3: 80 } as const;
type Tier = keyof typeof COINS;
/** Teurere Ware bleibt dem Laden vorbehalten. */
const DEAREST = 140;
export const BETTORS = ['heinz', 'mia', 'kalle', 'bruno', 'lotte'] as const;
const DOUBLES: readonly FieldId[] = ['D20', 'D18', 'D16', 'D12', 'D10', 'D8', 'D6', 'D4', 'D2'];
const BULL: FieldId = 'D25';
const HIGH = 100;
const MIDDLE = 61;

type Holder = Pick<SaveV2, 'bets' | 'career' | 'wallet'>;
export const betsOf = (save: Pick<SaveV2, 'bets'>): BetState => save.bets ?? { day: '', n: 0, won: 0, last: '' };

/** Womit man wettet und wie schwer das ist. */
const taskOf = (rest: number, end: FieldId, isDoubleOut: boolean, pick: <T>(list: readonly T[]) => T): { field: FieldId | null; tier: Tier } => {
  const others = DOUBLES.filter((id) => id !== end && fieldById(id).score <= rest);
  if (isDoubleOut && end !== BULL && rest >= MIDDLE && pick([true, false, false])) return { field: BULL, tier: 3 };
  // Unter 61 wäre „noch in dieser Aufnahme“ zu leicht, dann muss es ein bestimmtes Doppel sein.
  if (isDoubleOut && others.length > 0 && (rest < MIDDLE || pick([true, false]))) return { field: pick(others), tier: 2 };
  return { field: null, tier: rest >= HIGH ? 3 : rest >= MIDDLE ? 2 : 1 };
};

const prizeOf = (save: Holder, tier: Tier, pick: <T>(list: readonly T[]) => T): BetPrize => {
  const goods = UNLOCKS.filter((unlock) => unlock.price > 0 && unlock.price <= (tier === 3 ? DEAREST : DEAREST / 2) && isAvailable(save.career, unlock) && !isUnlocked(save.wallet, unlock.id));
  return tier > 1 && goods.length > 0 && (tier === 3 || pick([true, false])) ? { good: pick(goods).id } : { coins: COINS[tier] };
};

/** Bietet jemand vor dieser Aufnahme eine Wette an? Derselbe Stand gibt immer dieselbe Antwort. */
export const offerBet = (save: Holder, state: MatchState, day: string): Bet | null => {
  const { format, seats, seat, phase, dartInVisit, playoff } = state;
  const { day: today, n, last } = betsOf(save);
  if (format.mode !== 'x01' || seats.length < 2 || seats[seat].profile !== 'owner' || seats.some(({ trial, ghost }) => trial || ghost)) return null;
  if (phase !== 'aiming' || dartInVisit > 0 || playoff || last === state.matchId || (today === day && n >= BETS_PER_DAY) || isShut(state.mode as X01State, seat)) return null;
  const aim = restOf(state, seat);
  if (!aim || !canFinish(aim.rest, 3, aim.out)) return null;
  const rng = createRng(hashInts(state.seed, state.unitNo, state.visitNo, seat, 0xbe7));
  if (rng.next() >= CHANCE) return null;
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng.next() * list.length)];
  const route = bestRoute(aim.rest, 3, aim.out)!.darts;
  const { field, tier } = taskOf(aim.rest, route[route.length - 1], outOf(aim.out) === 'double', pick);
  const from = pick(BETTORS.filter((id) => seats.every(({ rivalId }) => rivalId !== id)));
  return { from, field, rest: aim.rest, prize: prizeOf(save, tier, pick), match: state.matchId, unit: state.unitNo, visit: state.visitNo };
};

/** Merkt sich das Angebot. Wer ablehnt, wird in diesem Match nicht noch einmal gefragt. */
export const answerBet = (save: Pick<SaveV2, 'bets'>, bet: Bet, day: string, isTaken: boolean): BetState => {
  const { day: today, n, won } = betsOf(save);
  return { day, n: today === day ? n + 1 : 1, won, last: bet.match, ...(isTaken && { open: bet }) };
};

/** Läuft in diesem Match gerade eine Wette? */
export const openBet = (save: Pick<SaveV2, 'bets'>, matchId: string): Bet | null => {
  const { open } = betsOf(save);
  return open?.match === matchId ? open : null;
};

/** Kann genau dieser Dart sie gewinnen? */
export const isBetNear = (bet: Bet, state: MatchState): boolean => {
  const { seats, seat, phase } = state;
  if (seats[seat].profile !== 'owner' || phase !== 'aiming') return false;
  const aim = restOf(state, seat);
  return bet.field ? aim?.rest === fieldById(bet.field).score : planRoute(state)?.length === 1;
};

/** Wie eine Wette nach diesem Ereignis steht. `null` heißt: noch offen. */
export const judgeBet = (bet: Bet, effect: FlowEffect, state: MatchState): 'won' | 'lost' | null => {
  const isOwn = 'seat' in effect && state.seats[effect.seat].profile === 'owner';
  if (effect.t === 'dartScored' && isOwn && effect.verdict.kind === 'checkout') return bet.field === null || effect.dart.fieldId === bet.field ? 'won' : 'lost';
  if (effect.t === 'visitClosed' && isOwn && bet.field === null) return 'lost';
  return effect.t === 'unitWon' ? 'lost' : null;
};

/** Zahlt aus oder schließt sie still. Gehört einem die Ware inzwischen, gibt es Münzen. */
export const settleBet = (save: SaveV2, verdict: 'won' | 'lost'): BetPrize | null => {
  const { open, ...rest } = betsOf(save);
  if (!open) return null;
  save.bets = { ...rest, won: rest.won + (verdict === 'won' ? 1 : 0) };
  if (verdict === 'lost') return null;
  const prize = 'good' in open.prize && isUnlocked(save.wallet, open.prize.good) ? { coins: COINS[3] } : open.prize;
  if ('good' in prize) save.wallet.unlocked = [...save.wallet.unlocked, prize.good];
  else save.wallet.coins += prize.coins;
  return prize;
};

const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});
const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), 1e6) : 0);
const word = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

const parseBet = (value: unknown): Bet | null => {
  const raw = record(value);
  const prize = record(raw.prize);
  const good = UNLOCKS.find(({ id, price }) => id === prize.good && price > 0 && price <= DEAREST);
  const field = raw.field === null ? null : [...DOUBLES, BULL].find((id) => id === raw.field);
  if (field === undefined || !BETTORS.includes(raw.from as never) || !word(raw.match, 80)) return null;
  return { from: raw.from as string, field, rest: count(raw.rest), prize: good ? { good: good.id } : { coins: Math.min(count(prize.coins), COINS[3]) }, match: word(raw.match, 80), unit: count(raw.unit), visit: count(raw.visit) };
};

export const parseBets = (value: unknown): BetState => {
  const raw = record(value);
  const open = raw.open === undefined ? null : parseBet(raw.open);
  return { day: word(raw.day, 10), n: count(raw.n), won: count(raw.won), last: word(raw.last, 80), ...(open && { open }) };
};
