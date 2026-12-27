import { UNLOCKS, isAvailable, isUnlocked } from '../career/career';
import type { FlowEffect, MatchState, Seat } from '../flow/matchFlow';
import type { ModeId } from '../flow/modeEngine';
import { fieldById } from '../rules/board';
import { createRng, hashInts } from '../rules/rng';
import { isInField, type ScoredDart } from '../rules/x01';
import { rpgOf } from '../rpg/player';
import type { SaveV2 } from '../save/schema';
import { weekOf } from './weekly';

// Zwei weitere Tagesziele neben dem großen aus career/dailyGoal.ts und die Stempelkarte mit fünf Wochenzielen.

/** Ereignis aus Sicht des Besitzers. `darts` ist die Aufnahme bis hierher. */
interface Seen {
  effect: FlowEffect;
  state: MatchState;
  own: Seat;
  darts: readonly ScoredDart[];
  /** Punkte der Aufnahme sind das, was in der Scheibe steckt. */
  plain: boolean;
  day: string;
}
/** Schritte, oder was neu dazukam. Dasselbe zählt dann nur einmal. */
type Gain = number | readonly string[];

export interface Goal {
  id: string;
  target: number;
  count(seen: Seen): Gain;
}
export interface GoalEntry {
  id: string;
  n: number;
  /** Was schon gezählt hat, zum Beispiel die getroffenen Zahlen. */
  seen?: string[];
}
export interface GoalState {
  day: string;
  today: GoalEntry[];
  week: string;
  card: GoalEntry[];
  /** Volle Stempelkarten insgesamt. */
  full: number;
}

export const GOAL_PAY = { day: { coins: 20, xp: 20 }, week: { coins: 30, xp: 40 }, card: 120 } as const;
/** Auf der vollen Karte liegt Ware bis zu diesem Preis, auf jeder vierten etwas Größeres. */
const GIFT = 160;
const BIG_GIFT = 320;
export const BIG_EVERY = 4;

const dart = (test: (field: ReturnType<typeof fieldById>) => boolean) => ({ effect, own }: Seen): number =>
  effect.t === 'dartScored' && effect.seat === own && isInField(effect.dart) && test(fieldById(effect.dart.fieldId)) ? 1 : 0;
const visit = (test: (score: number, segments: (number | null)[], darts: readonly ScoredDart[]) => boolean) => ({ effect, own, plain, darts }: Seen): number =>
  effect.t === 'visitClosed' && effect.seat === own && plain && !effect.bust && test(effect.score, darts.map(({ fieldId }) => fieldById(fieldId).segment), darts) ? 1 : 0;
const full = (darts: readonly ScoredDart[]): boolean => darts.length === 3 && darts.every(isInField);
const checkout = ({ effect, own }: Seen): number => (effect.t === 'dartScored' && effect.seat === own && effect.verdict.kind === 'checkout' ? 1 : 0);
const isOver = ({ effect }: Seen): boolean => effect.t === 'phase' && effect.phase === 'result';
const isDuel = ({ seats }: MatchState): boolean => seats.length > 1;
const win = (seen: Seen): boolean => seen.effect.t === 'matchWon' && seen.effect.seat === seen.own && isDuel(seen.state);
const boardOf = ({ format }: MatchState): string => format.board ?? 'steel';

/** Kleine Ziele, die neben dem großen auf der Tagestafel stehen. */
export const SMALL_GOALS: readonly Goal[] = [
  { id: 'bett', target: 1, count: visit((_, segments, darts) => full(darts) && new Set(segments).size === 1) },
  { id: 'strasse', target: 1, count: visit((_, segments, darts) => full(darts) && isStreet(segments)) },
  { id: 'schnapszahl', target: 1, count: visit((score) => score >= 11 && new Set(String(score)).size === 1) },
  { id: 'gerade', target: 3, count: visit((_, segments, darts) => full(darts) && segments.every((n) => n !== null && n !== 25 && n % 2 === 0)) },
  { id: 'ungerade', target: 3, count: visit((_, segments, darts) => full(darts) && segments.every((n) => n !== null && n !== 25 && n % 2 === 1)) },
  { id: 'neunzehn', target: 10, count: dart(({ segment }) => segment === 19) },
  { id: 'vierziger', target: 6, count: visit((score) => score >= 40) },
  { id: 'fruehstueck', target: 1, count: visit((score) => score === 26) },
  { id: 'partien', target: 3, count: (seen) => (isOver(seen) ? 1 : 0) },
  { id: 'automat', target: 1, count: (seen) => (isOver(seen) && boardOf(seen.state) === 'soft' ? 1 : 0) },
  { id: 'glueckszahl', target: 7, count: dart(({ segment }) => segment === 7) }
];

/** Drei Nachbarn der Reihe nach, egal in welcher Reihenfolge geworfen. */
function isStreet(segments: readonly (number | null)[]): boolean {
  const [a, b, c] = segments.map((n) => n ?? 99).sort((x, y) => x - y);
  return c <= 20 && b === a + 1 && c === b + 1;
}

/** Aus jeder Reihe kommt ein Stempelfeld, damit eine Karte nie nur aus Treffern oder nur aus Siegen besteht. */
export const WEEK_ROWS: readonly (readonly Goal[])[] = [
  [
    { id: 'w-triples', target: 40, count: dart(({ ring }) => ring === 'triple') },
    { id: 'w-doppel', target: 30, count: dart(({ ring }) => ring === 'double') },
    { id: 'w-bullen', target: 20, count: dart(({ segment }) => segment === 25) }
  ],
  [
    { id: 'w-hunderter', target: 5, count: visit((score) => score >= 100) },
    { id: 'w-finish', target: 8, count: checkout },
    { id: 'w-bett', target: 4, count: visit((_, segments, darts) => full(darts) && new Set(segments).size === 1) }
  ],
  [
    { id: 'w-siege', target: 6, count: (seen) => (win(seen) ? 1 : 0) },
    { id: 'w-rivalen', target: 3, count: (seen) => (win(seen) ? seen.state.seats.flatMap(({ rivalId }) => (rivalId ? [rivalId] : [])) : 0) }
  ],
  [
    { id: 'w-runde', target: 20, count: ({ effect, own }) => (effect.t === 'dartScored' && effect.seat === own && isInField(effect.dart) && fieldById(effect.dart.fieldId).segment !== 25 ? [String(fieldById(effect.dart.fieldId).segment)] : 0) },
    { id: 'w-modi', target: 4, count: (seen) => (isOver(seen) ? [seen.state.format.mode] : 0) },
    { id: 'w-beide', target: 2, count: (seen) => (win(seen) ? [boardOf(seen.state)] : 0) }
  ],
  [
    { id: 'w-tage', target: 4, count: (seen) => (isOver(seen) ? [seen.day] : 0) },
    { id: 'w-tafel', target: 8, count: () => 0 }
  ]
];

const ALL = [...SMALL_GOALS, ...WEEK_ROWS.flat()];
export const goalOf = (id: string): Goal | undefined => ALL.find((goal) => goal.id === id);
export const isReached = ({ id, n }: GoalEntry): boolean => n >= (goalOf(id)?.target ?? Infinity);
/** Was bei Zielen zum Sammeln noch fehlt: Zahlen der Scheibe, `steel` oder `soft`. */
export const missingOf = ({ id, seen = [] }: GoalEntry): string[] => {
  const all = id === 'w-runde' ? Array.from({ length: 20 }, (_, i) => String(i + 1)) : id === 'w-beide' ? ['steel', 'soft'] : [];
  return all.filter((one) => !seen.includes(one));
};
export const stamps = ({ card }: GoalState): number => card.filter(isReached).length;

const seedOf = (text: string): number => hashInts(...[...text].map((char) => char.charCodeAt(0)));

/** Zwei verschiedene kleine Ziele. Benachbarte Tage teilen sich keines, denn jede Runde läuft einmal durch alle. */
const smallFor = (day: string): GoalEntry[] => {
  const number = Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  // 11 ist teilerfremd zu 2 und 5: Fünf Tage lang kommt nichts doppelt, danach verschiebt sich die Paarung.
  const at = (number * 2) % SMALL_GOALS.length;
  return [at, (at + 1) % SMALL_GOALS.length].map((i) => ({ id: SMALL_GOALS[i].id, n: 0 }));
};
const cardFor = (week: string): GoalEntry[] => {
  const rng = createRng(seedOf(week));
  return WEEK_ROWS.map((row) => ({ id: row[Math.floor(rng.next() * row.length)].id, n: 0 }));
};

/** Ziele zu diesem Tag. Tag und Woche wechseln unabhängig, volle Karten bleiben gezählt. */
export const goalsFor = (goals: GoalState | undefined, day: string): GoalState => {
  const week = weekOf(day);
  if (goals && goals.day === day && goals.week === week) return goals;
  return {
    day,
    today: goals?.day === day ? goals.today : smallFor(day),
    week,
    card: goals?.week === week ? goals.card : cardFor(week),
    full: goals?.full ?? 0
  };
};

// --- Zählen im Match -----------------------------------------------------------

const PLAIN: readonly ModeId[] = ['x01', 'practice', 'countup'];

export interface GoalRun {
  own: Seat;
  plain: boolean;
  darts: readonly ScoredDart[];
}
export const startGoals = (state: MatchState): GoalRun | null => {
  const own = state.seats.findIndex(({ profile }) => profile === 'owner');
  if (own < 0 || state.format.mode === 'drill') return null;
  const midVisit = state.seat === own && ['aiming', 'flight', 'landed'].includes(state.phase);
  return { own, plain: PLAIN.includes(state.format.mode), darts: midVisit ? state.visitDarts : [] };
};

export type GoalNews = { kind: 'day' | 'week'; id: string; coins: number } | { kind: 'card'; full: number; gift: { good: string } | { coins: number } };

const grown = (entry: GoalEntry, gain: Gain): GoalEntry => {
  const target = goalOf(entry.id)?.target ?? 0;
  if (entry.n >= target) return entry;
  if (typeof gain === 'number') return gain === 0 ? entry : { ...entry, n: Math.min(entry.n + gain, target) };
  const seen = [...new Set([...(entry.seen ?? []), ...gain])];
  return seen.length === entry.n ? entry : { ...entry, n: Math.min(seen.length, target), seen };
};

/** Was auf der Tagestafel geschafft ist, für das Wochenziel „Tafel“. */
const ticked = ({ day, today }: GoalState, daily: SaveV2['daily']): string[] => [...today.filter(isReached).map(({ id }) => `${day}:${id}`), ...(daily?.done ? [`${daily.day}:haupt`] : [])];

/** Ein Ereignis des Ablaufs. `goals` ist derselbe Stand, wenn sich nichts getan hat. */
export const countGoals = (save: Pick<SaveV2, 'goals' | 'daily'>, run: GoalRun, effect: FlowEffect, state: MatchState): { run: GoalRun; goals: GoalState | undefined; reached: { kind: 'day' | 'week'; id: string }[]; isFull: boolean } => {
  const { goals } = save;
  const isOwn = 'seat' in effect && effect.seat === run.own;
  const darts = isOwn && effect.t === 'dartScored' ? [...run.darts, effect.dart] : run.darts;
  const next = { ...run, darts: isOwn && effect.t === 'visitClosed' ? [] : darts };
  if (!goals) return { run: next, goals, reached: [], isFull: false };
  const seen: Seen = { effect, state, own: run.own, darts, plain: run.plain, day: goals.day };
  const step = (entry: GoalEntry): GoalEntry => grown(entry, goalOf(entry.id)?.count(seen) ?? 0);
  const today = goals.today.map(step);
  const done = ticked({ ...goals, today }, save.daily);
  const card = goals.card.map((entry) => (entry.id === 'w-tafel' ? grown(entry, done) : step(entry)));
  if (today.every((entry, i) => entry === goals.today[i]) && card.every((entry, i) => entry === goals.card[i])) return { run: next, goals, reached: [], isFull: false };
  const fresh = (kind: 'day' | 'week', before: readonly GoalEntry[], after: readonly GoalEntry[]) => after.flatMap((entry, i) => (isReached(entry) && !isReached(before[i]) ? [{ kind, id: entry.id }] : []));
  const isFull = card.every(isReached) && !goals.card.every(isReached);
  return { run: next, goals: { ...goals, today, card, full: goals.full + (isFull ? 1 : 0) }, reached: [...fresh('day', goals.today, today), ...fresh('week', goals.card, card)], isFull };
};

/** Zahlt im frischen Spielstand aus, was dieses Ereignis geschafft hat. */
export const bookGoals = (save: SaveV2, run: GoalRun, effect: FlowEffect, state: MatchState): GoalNews[] => {
  const { goals, reached, isFull } = countGoals(save, run, effect, state);
  if (!goals || goals === save.goals) return [];
  save.goals = goals;
  const news = reached.map(({ kind, id }): GoalNews => ({ kind, id, coins: GOAL_PAY[kind].coins }));
  if (reached.length > 0) {
    const rpg = rpgOf(save);
    save.rpg = { ...rpg, xp: rpg.xp + reached.reduce((sum, { kind }) => sum + GOAL_PAY[kind].xp, 0) };
    save.wallet.coins += reached.reduce((sum, { kind }) => sum + GOAL_PAY[kind].coins, 0);
  }
  if (!isFull) return news;
  const goods = UNLOCKS.filter((unlock) => unlock.price > 0 && unlock.price <= (goals.full % BIG_EVERY === 0 ? BIG_GIFT : GIFT) && isAvailable(save.career, unlock) && !isUnlocked(save.wallet, unlock.id));
  // Das wertvollste Drittel, sonst läge nach einer ganzen Woche ein Flightmuster darin.
  const best = [...goods].sort((a, b) => b.price - a.price).slice(0, Math.max(1, Math.ceil(goods.length / 3)));
  const good: (typeof best)[number] | undefined = best[Math.floor(createRng(seedOf(goals.week)).next() * best.length)];
  const gift: { good: string } | { coins: number } = good ? { good: good.id } : { coins: GOAL_PAY.card };
  if ('good' in gift) save.wallet.unlocked = [...save.wallet.unlocked, gift.good];
  else save.wallet.coins += gift.coins;
  return [...news, { kind: 'card', full: goals.full, gift }];
};

// --- Lesen -----------------------------------------------------------------------

const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});
const count = (n: unknown, max: number): number => (typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), max) : 0);
const entries = (value: unknown, allowed: readonly (readonly Goal[])[]): GoalEntry[] | null => {
  if (!Array.isArray(value) || value.length !== allowed.length) return null;
  const list = value.flatMap((entry: unknown, i) => {
    const raw = record(entry);
    const goal = allowed[i].find(({ id }) => id === raw.id);
    if (!goal) return [];
    const seen = Array.isArray(raw.seen) ? raw.seen.filter((word): word is string => typeof word === 'string').map((word) => word.slice(0, 40)).slice(0, 40) : null;
    return [{ id: goal.id, n: seen ? Math.min(seen.length, goal.target) : count(raw.n, goal.target), ...(seen && { seen }) }];
  });
  return list.length === allowed.length ? list : null;
};

/** Kaputtes fällt weg, dann beginnt der Tag oder die Woche neu. Volle Karten bleiben. */
export const parseGoals = (value: unknown): GoalState | undefined => {
  const raw = record(value);
  const [today, card] = [entries(raw.today, [SMALL_GOALS, SMALL_GOALS]), entries(raw.card, WEEK_ROWS)];
  if (typeof raw.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(raw.day)) return undefined;
  const week = weekOf(raw.day);
  return { day: raw.day, today: today ?? smallFor(raw.day), week, card: raw.week === week && card ? card : cardFor(week), full: count(raw.full, 1e5) };
};
