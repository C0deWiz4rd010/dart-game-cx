import type { SiteId } from '../bar/sites';
import { opponentAt, tierReached } from '../career/ladder';
import { errandsOf } from '../extras/errands';
import type { CareerState, SaveV2 } from '../save/schema';
import type { ClueStep, MatchStep, SceneStep } from './chapters';
import type { TaleMatch } from './tale';

// Die kleinen Geschichten der Stammgäste. Jede hat denselben Bau: Szene, ein Auftrag, Szene, Match, Szene.

export const SIDE_IDS = ['heinz', 'mia', 'kalle', 'bruno', 'selma', 'rex', 'lotte'] as const;
export type SideId = (typeof SIDE_IDS)[number];
export const isSide = (id: string): id is SideId => (SIDE_IDS as readonly string[]).includes(id);

/** Ein Auftrag für diesen Gast, egal welcher. */
export interface ErrandStep {
  kind: 'errand';
  id: string;
}
export type SideStep = SceneStep | ErrandStep | MatchStep | ClueStep;

export interface SideState {
  /** Schritte, die hinter einem liegen. */
  step: number;
  /** So viele Aufträge waren schon erledigt, als er um Hilfe bat. */
  from?: number;
  /** So oft ging sein Match schon verloren. */
  lost?: number;
}
export type SideBook = Partial<Record<SideId, SideState>>;

type Twist = Omit<MatchStep, 'kind' | 'id'>;
const OPEN = { start: 301, out: 'single', legsToWin: 1 } as const;

/** Wer eine Geschichte erzählt, spielt am Ende meist auch selbst. */
const story = (id: SideId, match: Twist, at: SiteId = 'kneipe'): readonly SideStep[] => {
  const scene = (no: number): SceneStep => ({ kind: 'scene', id: `${id}${no}`, caller: id, at });
  return [scene(1), { kind: 'errand', id: `${id}Bitte` }, scene(2), { kind: 'match', id: `${id}Match`, ...match }, scene(3)];
};

export const SIDES: Record<SideId, readonly SideStep[]> = {
  heinz: story('heinz', { site: 'kneipe', rival: 'heinz', offset: 8, rules: { start: 501, out: 'single', legsToWin: 1 } }),
  mia: story('mia', { site: 'kneipe', rival: 'mia', rules: { ...OPEN, rests: [301, 251] } }),
  kalle: story('kalle', { site: 'kneipe', rival: 'kalle', rules: { ...OPEN, out: 'double' } }),
  bruno: story('bruno', { site: 'kneipe', rival: 'bruno', rules: { start: 170, out: 'double', legsToWin: 1, only: 'double' } }),
  selma: story('selma', { site: 'kneipe', rival: 'selma', offset: -8, rules: { start: 301, out: 'double', legsToWin: 1, dim: true } }),
  rex: story('rex', { site: 'halle', rival: 'rex', offset: -14, rules: { start: 301, out: 'double', legsToWin: 1 } }),
  lotte: story('lotte', { site: 'spielhalle', rival: 'heinz', offset: 12, rules: { ...OPEN, board: 'soft' }, round: 'final' }, 'spielhalle')
};

/** Münzen am Ende, und noch einmal so viele, wenn der Jubel schon gekauft ist. */
export const SIDE_COINS = { done: 60, instead: 40 } as const;

type Holder = Pick<SaveV2, 'career' | 'errands'>;
const stateOf = ({ sides }: Pick<CareerState, 'sides'>, id: SideId): SideState => sides?.[id] ?? { step: 0 };

/** Wer sich noch nicht kennt, erzählt sich nichts. */
export const isSideOpen = (career: CareerState, id: SideId): boolean => (id === 'lotte' ? tierReached(career, 'verein') : (career.beaten[id] ?? 0) > 0);
export const isSideDone = (career: Pick<CareerState, 'sides'>, id: SideId): boolean => stateOf(career, id).step >= SIDES[id].length;
export const sidesDone = (career: Pick<CareerState, 'sides'>): SideId[] => SIDE_IDS.filter((id) => isSideDone(career, id));
export const hasSideBegun = (career: Pick<CareerState, 'sides'>, id: SideId): boolean => stateOf(career, id).step > 0;

/** Wie viele Schritte hinter einem liegen. Der Auftrag zählt, sobald er erledigt ist. */
export const sideAt = (save: Holder, id: SideId): number => {
  const { step, from = 0 } = stateOf(save.career, id);
  return SIDES[id][step]?.kind === 'errand' && (errandsOf(save).done[id] ?? 0) > from ? step + 1 : step;
};

/** Was bei diesem Gast als Nächstes kommt. `null`, wenn er noch nichts erzählt oder schon alles. */
export const sideNow = (save: Holder, id: SideId): SideStep | null => (isSideOpen(save.career, id) ? (SIDES[id][sideAt(save, id)] ?? null) : null);

const withSide = (career: CareerState, id: SideId, state: SideState): CareerState => ({ ...career, sides: { ...career.sides, [id]: state } });

/** Nach einer Szene. `null`, wenn sie gar nicht dran ist. */
export const withSideScene = (save: Holder, id: SideId, scene: string): { career: CareerState; done: boolean } | null => {
  const now = sideNow(save, id);
  if (now?.kind !== 'scene' || now.id !== scene) return null;
  const step = sideAt(save, id) + 1;
  const from = SIDES[id][step]?.kind === 'errand' ? (errandsOf(save).done[id] ?? 0) : 0;
  return { career: withSide(save.career, id, { step, ...(from > 0 && { from }) }), done: step >= SIDES[id].length };
};

/** Die Spur ist gefunden. `null`, wenn gerade keine liegt. */
export const withSideClue = (save: Holder, id: SideId, clue: string): CareerState | null => {
  const now = sideNow(save, id);
  return now?.kind === 'clue' && now.id === clue ? withSide(save.career, id, { step: sideAt(save, id) + 1 }) : null;
};

// --- Matches -------------------------------------------------------------------

const PREFIX = 'side:';
export const isSideId = (matchId: string): boolean => matchId.startsWith(PREFIX);
export interface SideMatch extends TaleMatch {
  side: SideId;
}
/** Wie in der großen Geschichte kommt einem der Gegner nach jeder Niederlage entgegen. */
const MERCY = { perLoss: 5, most: 20 } as const;

export const sideMatch = (career: CareerState, id: SideId): SideMatch | null => {
  const { step: at, lost = 0 } = stateOf(career, id);
  const step = SIDES[id][at];
  if (step?.kind !== 'match' || !isSideOpen(career, id)) return null;
  const base = opponentAt(step.rival, 0);
  const strength = Math.max(base.strength + (step.offset ?? 0) - Math.min(lost * MERCY.perLoss, MERCY.most), 10);
  return { id: `${PREFIX}${id}:${lost}`, kind: 'tale', side: id, step, opponent: { ...base, strength }, format: { mode: 'x01', ...step.rules } };
};
export const sideMatchById = (career: CareerState, matchId: string): SideMatch | null => {
  const id = matchId.split(':')[1] ?? '';
  const match = isSide(id) ? sideMatch(career, id) : null;
  return match?.id === matchId ? match : null;
};
export const withSideMatch = (career: CareerState, id: SideId, won: boolean): CareerState => {
  const { step, lost = 0 } = stateOf(career, id);
  return withSide(career, id, won ? { step: step + 1 } : { step, lost: lost + 1 });
};

// --- Lesen ---------------------------------------------------------------------

export const parseSides = (value: unknown, count: (value: unknown) => number): SideBook | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const book: SideBook = {};
  for (const id of SIDE_IDS) {
    const entry = raw[id];
    if (typeof entry !== 'object' || entry === null) continue;
    const { step, from, lost } = entry as Record<string, unknown>;
    const at = Math.min(count(step), SIDES[id].length);
    if (at > 0) book[id] = { step: at, ...(count(from) > 0 && { from: count(from) }), ...(count(lost) > 0 && { lost: count(lost) }) };
  }
  return Object.keys(book).length > 0 ? book : undefined;
};
