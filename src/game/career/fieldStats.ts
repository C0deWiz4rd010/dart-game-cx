import { ALL_FIELDS, SEGMENTS, STEEL, type BoardId, type BoardSpec, type FieldId } from '../rules/board';
import { meantPoint } from '../throw/resolveThrow';
import type { SettledThrow } from '../throw/settleLanding';

/** Treffer je Feld und Quote je Doppel. Nur Felder mit mindestens einem Treffer stehen darin. */
export interface FieldStats {
  hits: Record<FieldId, number>;
  /** Darts, die auf dieses Doppel gezielt waren, auch auf das Bull (`D25`). */
  aimed: Record<FieldId, number>;
  /** Davon genau getroffen. */
  made: Record<FieldId, number>;
}

/** Scheibe und Automat getrennt, dort sind die Felder verschieden groß. */
export type FieldBook = Partial<Record<BoardId, FieldStats>>;

export const emptyFields = (): FieldStats => ({ hits: {}, aimed: {}, made: {} });

const plusOne = (list: Record<FieldId, number>, id: FieldId): Record<FieldId, number> => ({ ...list, [id]: (list[id] ?? 0) + 1 });

export const addFieldDart = (stats: FieldStats, { aim, settled, breakdown }: SettledThrow, board: BoardSpec = STEEL): FieldStats => {
  const target = board.fieldAt(meantPoint(aim, breakdown));
  const id = settled.kind === 'stuck' && settled.field.ring !== 'miss' ? settled.field.id : null;
  if (!id && !target.isDouble) return stats;
  return {
    hits: id ? plusOne(stats.hits, id) : stats.hits,
    aimed: target.isDouble ? plusOne(stats.aimed, target.id) : stats.aimed,
    made: target.isDouble && id === target.id ? plusOne(stats.made, id) : stats.made
  };
};

const addLists = (a: Record<FieldId, number>, b: Record<FieldId, number>): Record<FieldId, number> => {
  const sum = { ...a };
  for (const [id, n] of Object.entries(b)) sum[id] = (sum[id] ?? 0) + n;
  return sum;
};

export const mergeFields = (a: FieldStats | undefined, b: FieldStats): FieldStats => (a ? { hits: addLists(a.hits, b.hits), aimed: addLists(a.aimed, b.aimed), made: addLists(a.made, b.made) } : b);

export const isEmptyFields = ({ hits, aimed }: FieldStats): boolean => Object.keys(hits).length === 0 && Object.keys(aimed).length === 0;

/** Beide Scheiben zusammen. */
export const allFields = (book: FieldBook | undefined): FieldStats => mergeFields(book?.steel, book?.soft ?? emptyFields());

// --- Doppelquote ---------------------------------------------------------------

/** Darunter wird keine Quote gezeigt. */
export const QUOTE_FROM = 20;
/** Darunter rät niemand zu einem Doppel. */
export const ADVICE_FROM = 30;

export interface Quote {
  number: number;
  made: number;
  aimed: number;
  share: number;
}

/** Alle 20 Zahlen in der Reihenfolge der Scheibe, dann das Bull. */
export const NUMBERS: readonly number[] = [...SEGMENTS, 25];

export const quoteOf = ({ aimed, made }: FieldStats, number: number): Quote => {
  const id = `D${number}`;
  const [tries, hits] = [aimed[id] ?? 0, made[id] ?? 0];
  return { number, made: hits, aimed: tries, share: tries > 0 ? hits / tries : 0 };
};

/** Bestes und schwächstes Doppel mit genug Versuchen. `null`, solange es keine zwei gibt, die sich klar unterscheiden. */
export const doubleAdvice = (stats: FieldStats): { best: Quote; worst: Quote } | null => {
  const known = NUMBERS.map((number) => quoteOf(stats, number)).filter(({ aimed }) => aimed >= ADVICE_FROM);
  if (known.length < 2) return null;
  const sorted = [...known].sort((a, b) => b.share - a.share);
  const [best, worst] = [sorted[0], sorted[sorted.length - 1]];
  // Der Unterschied muss größer sein als der Zufall bei so wenigen Versuchen.
  const noise = Math.sqrt((best.share * (1 - best.share)) / best.aimed + (worst.share * (1 - worst.share)) / worst.aimed);
  return best.share - worst.share > 1.5 * noise ? { best, worst } : null;
};

// --- Scheibenmeister -----------------------------------------------------------

export const RANKS = ['bronze', 'silber', 'gold'] as const;
export type RankId = (typeof RANKS)[number];

type Task = 'hits' | 'triples' | 'doubles' | 'bulls';
interface Step {
  task: Task;
  goal: number;
}

/** Was eine Zahl für Bronze, Silber und Gold braucht. */
export const STAR_STEPS: readonly Step[] = [{ task: 'hits', goal: 10 }, { task: 'triples', goal: 5 }, { task: 'doubles', goal: 3 }];
/** Das Bull hat kein Triple. */
const BULL_STEPS: readonly Step[] = [{ task: 'hits', goal: 10 }, { task: 'bulls', goal: 5 }, { task: 'bulls', goal: 15 }];

const countOf = ({ hits, made }: FieldStats, number: number, task: Task): number => {
  switch (task) {
    case 'hits':
      return ['S', 'D', 'T'].reduce((sum, ring) => sum + (hits[`${ring}${number}`] ?? 0), 0);
    case 'triples':
      return hits[`T${number}`] ?? 0;
    case 'doubles':
      return made[`D${number}`] ?? 0;
    case 'bulls':
      return hits.D25 ?? 0;
  }
};

export interface Mastery {
  /** Erreichte Stufe, 0 ist noch keine. */
  rank: 0 | 1 | 2 | 3;
  /** Was für die nächste fehlt, `null` bei Gold. */
  next: { task: Task; missing: number } | null;
}

/** Jede Stufe setzt die vorige voraus. */
export const masteryOf = (stats: FieldStats, number: number): Mastery => {
  const steps = number === 25 ? BULL_STEPS : STAR_STEPS;
  const open = steps.findIndex(({ task, goal }) => countOf(stats, number, task) < goal);
  if (open < 0) return { rank: 3, next: null };
  const { task, goal } = steps[open];
  return { rank: open as 0 | 1 | 2, next: { task, missing: goal - countOf(stats, number, task) } };
};

/** Stufe jeder Zahl in der Reihenfolge von `NUMBERS`. */
export const ranksOf = (stats: FieldStats): number[] => NUMBERS.map((number) => masteryOf(stats, number).rank);

/** Lohn beim Erreichen von Bronze, Silber und Gold. */
export const RANK_COINS = [5, 10, 25] as const;
export const RANK_XP = [10, 25, 60] as const;

export interface RankUp {
  number: number;
  rank: RankId;
}

/** Neue Stufen zwischen zwei Ständen. Wer eine überspringt, bekommt beide. */
export const rankUps = (before: FieldStats, after: FieldStats): RankUp[] => {
  const [old, now] = [ranksOf(before), ranksOf(after)];
  return NUMBERS.flatMap((number, i) => RANKS.slice(old[i], Math.max(now[i], old[i])).map((rank) => ({ number, rank })));
};

/** Von jeder Zahl nur die höchste neue Stufe. */
export const topRanks = (ups: readonly RankUp[]): RankUp[] => ups.filter(({ number }, i) => !ups.slice(i + 1).some((later) => later.number === number));

const sumRanks = (ups: readonly RankUp[], pay: readonly number[]): number => ups.reduce((sum, { rank }) => sum + pay[RANKS.indexOf(rank)], 0);
export const rankCoins = (ups: readonly RankUp[]): number => sumRanks(ups, RANK_COINS);
export const rankXp = (ups: readonly RankUp[]): number => sumRanks(ups, RANK_XP);

// --- Lesen -----------------------------------------------------------------------

const IDS = new Set(ALL_FIELDS.map(({ id }) => id));
const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

const parseList = (value: unknown, allowed: (id: string) => boolean, most: (id: string) => number = () => 1e7): Record<FieldId, number> =>
  Object.fromEntries(
    Object.entries(record(value)).flatMap(([id, n]) => {
      if (!allowed(id) || typeof n !== 'number' || !Number.isFinite(n)) return [];
      const count = Math.min(Math.round(n), most(id));
      return count > 0 ? [[id, count]] : [];
    })
  );

const parseFields = (value: unknown): FieldStats | null => {
  const raw = record(value);
  const isDouble = (id: string): boolean => IDS.has(id) && id.startsWith('D');
  const aimed = parseList(raw.aimed, isDouble);
  const stats = { hits: parseList(raw.hits, (id) => IDS.has(id)), aimed, made: parseList(raw.made, isDouble, (id) => aimed[id] ?? 0) };
  return isEmptyFields(stats) ? null : stats;
};

export const parseFieldBook = (value: unknown): FieldBook => {
  const raw = record(value);
  const [steel, soft] = [parseFields(raw.steel), parseFields(raw.soft)];
  return { ...(steel && { steel }), ...(soft && { soft }) };
};
