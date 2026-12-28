import type { FlowEffect, MatchState, Seat } from '../flow/matchFlow';
import type { ModeId } from '../flow/modeEngine';
import { fieldById, type Ring } from '../rules/board';
import { isInField, type ScoredDart } from '../rules/x01';
import type { MachineId } from '../arcade/core';
import { rpgOf } from '../rpg/player';
import { hasTalent } from '../rpg/talents';
import type { SaveV2 } from '../save/schema';

/** Eine Aufnahme, wie ein Gast sie sieht. */
export interface SeenVisit {
  darts: readonly ScoredDart[];
  score: number;
  bust: boolean;
}

/** Aufträge der Gäste. Gezählt wird, was beim Spielen ohnehin passiert, nie gegen die Zeit. */
export interface Errand {
  id: string;
  from: string;
  /** So oft muss es klappen. */
  target: number;
  coins: number;
  dart?(dart: ScoredDart, isFinish: boolean): boolean;
  visit?(visit: SeenVisit): boolean;
  /** Ein gewonnenes Match gegen mindestens einen anderen. */
  win?(state: MatchState): boolean;
  /** Eine Partie an einem Spielautomaten der Halle. */
  arcade?(id: MachineId, points: number): boolean;
}

export interface ErrandState {
  /** Angenommen, der älteste zuerst. */
  open: { id: string; n: number }[];
  /** Erledigte Aufträge je Gast. */
  done: Record<string, number>;
  /** An diesem Tag wurde schon getauscht. */
  swapped?: string;
}

export const MAX_ERRANDS = 3;
type Holder = Pick<SaveV2, 'errands' | 'rpg' | 'stats'>;
/** Ins Auftragsbuch passt einer mehr. */
export const errandLimit = (save: Holder): number => MAX_ERRANDS + (hasTalent(rpgOf(save), 'auftragsbuch') ? 1 : 0);

const on = (test: (field: ReturnType<typeof fieldById>) => boolean) => (dart: ScoredDart): boolean => isInField(dart) && test(fieldById(dart.fieldId));
const ring = (...rings: Ring[]) => on((field) => rings.includes(field.ring));
const number = (segment: number) => on((field) => field.segment === segment);
const exactly = (score: number) => (visit: SeenVisit): boolean => !visit.bust && visit.score === score;
const full = ({ darts }: SeenVisit): boolean => darts.length === 3 && darts.every(isInField);
const segments = ({ darts }: SeenVisit): (number | null)[] => darts.map(({ fieldId }) => fieldById(fieldId).segment);

export const ERRANDS: readonly Errand[] = [
  { id: 'fuenfzigsieben', from: 'heinz', target: 1, coins: 70, visit: exactly(57) },
  { id: 'fruehstueck', from: 'heinz', target: 1, coins: 60, visit: exactly(26) },
  { id: 'jahrgang', from: 'heinz', target: 6, coins: 70, dart: number(19) },
  { id: 'dreierlei', from: 'mia', target: 3, coins: 60, visit: (visit) => full(visit) && new Set(segments(visit)).size === 3 },
  { id: 'vollekraft', from: 'mia', target: 4, coins: 80, dart: ring('triple') },
  { id: 'nachbarn', from: 'mia', target: 1, coins: 80, visit: (visit) => full(visit) && [20, 1, 5].every((n) => segments(visit).includes(n)) },
  { id: 'stammplatz', from: 'kalle', target: 12, coins: 60, dart: number(20) },
  { id: 'zapfhahn', from: 'kalle', target: 3, coins: 80, dart: ring('bull', 'outerBull') },
  { id: 'feierabend', from: 'kalle', target: 2, coins: 90, win: () => true },
  { id: 'feuchte', from: 'bruno', target: 5, coins: 90, dart: ring('double') },
  { id: 'hammer', from: 'bruno', target: 2, coins: 90, visit: ({ score, bust }) => !bust && score >= 80 },
  { id: 'amboss', from: 'bruno', target: 1, coins: 100, visit: (visit) => full(visit) && new Set(segments(visit)).size === 1 },
  { id: 'primzahl', from: 'selma', target: 1, coins: 90, visit: ({ score, bust }) => !bust && [41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 167].includes(score) },
  { id: 'gerade', from: 'selma', target: 2, coins: 80, visit: (visit) => full(visit) && segments(visit).every((n) => n !== null && n !== 25 && n % 2 === 0) },
  { id: 'sauber', from: 'selma', target: 2, coins: 110, dart: (dart, isFinish) => isFinish && fieldById(dart.fieldId).isDouble },
  { id: 'dreistellig', from: 'rex', target: 1, coins: 120, visit: ({ score, bust }) => !bust && score >= 100 },
  { id: 'buehnenreif', from: 'rex', target: 1, coins: 120, dart: ring('bull') },
  { id: 'glitzer', from: 'rex', target: 3, coins: 120, dart: on((field) => field.ring === 'triple' && field.segment === 20) },
  { id: 'blinken', from: 'lotte', target: 5, coins: 90, dart: ring('triple', 'bull') },
  { id: 'kassensturz', from: 'lotte', target: 1, coins: 90, visit: exactly(60) },
  { id: 'hausrekord', from: 'lotte', target: 2, coins: 100, win: ({ format }) => format.board === 'soft' },
  { id: 'muenzklang', from: 'lotte', target: 3, coins: 90, arcade: () => true },
  { id: 'krachmacher', from: 'mia', target: 1, coins: 80, arcade: (id, points) => id === 'keksklau' && points >= 5000 },
  { id: 'bauplan', from: 'selma', target: 1, coins: 100, arcade: (id, points) => id === 'block' && points >= 5000 },
  { id: 'vollgas', from: 'rex', target: 1, coins: 110, arcade: (id, points) => id === 'rennen' && points >= 8000 },
  { id: 'nahkampf', from: 'bruno', target: 1, coins: 90, arcade: (id, points) => id === 'faust' && points >= 6000 }
];

export const errandById = (id: string): Errand | undefined => ERRANDS.find((errand) => errand.id === id);
export const errandsOf = (save: Pick<SaveV2, 'errands'>): ErrandState => save.errands ?? { open: [], done: {} };

/** In der ersten Runde gibt es alles, danach die Hälfte. */
const payOf = (errand: Errand, done: number): number => (done < ERRANDS.filter(({ from }) => from === errand.from).length ? errand.coins : Math.round(errand.coins / 20) * 10);

export interface Offer {
  errand: Errand;
  coins: number;
  /** Fortschritt, `null` solange er nicht angenommen ist. */
  n: number | null;
}

/** Womit ein Gast gerade ankommt. `null`, wenn er nichts braucht. */
export const offerOf = (save: Pick<SaveV2, 'errands'>, who: string): Offer | null => {
  const { open, done } = errandsOf(save);
  const own = ERRANDS.filter(({ from }) => from === who);
  if (own.length === 0) return null;
  const times = done[who] ?? 0;
  const taken = open.find(({ id }) => errandById(id)?.from === who);
  const errand = (taken && errandById(taken.id)) ?? own[times % own.length];
  return { errand, coins: payOf(errand, times), n: taken ? taken.n : null };
};

export const isFull = (save: Holder): boolean => errandsOf(save).open.length >= errandLimit(save);

export const accept = (save: Holder, who: string): ErrandState => {
  const state = errandsOf(save);
  const offer = offerOf(save, who);
  return !offer || offer.n !== null || isFull(save) ? state : { ...state, open: [...state.open, { id: offer.errand.id, n: 0 }] };
};

/** Zurückgeben. Der Gast fragt später wieder danach. */
export const giveBack = (save: Pick<SaveV2, 'errands'>, id: string): ErrandState => {
  const state = errandsOf(save);
  return { ...state, open: state.open.filter((entry) => entry.id !== id) };
};

/** Mit dem Talent „Umtausch“ einmal am Tag. */
export const canSwapErrand = (save: Holder, day: string): boolean => hasTalent(rpgOf(save), 'umtausch') && errandsOf(save).swapped !== day;
/** Derselbe Gast, sein nächster Wunsch. */
export const swapErrand = (save: Holder, id: string, day: string): ErrandState => {
  const state = errandsOf(save);
  const old = errandById(id);
  if (!old || !canSwapErrand(save, day)) return state;
  const own = ERRANDS.filter(({ from }) => from === old.from);
  const next = own[(own.indexOf(old) + 1) % own.length];
  return { ...state, open: state.open.map((entry) => (entry.id === id ? { id: next.id, n: 0 } : entry)), swapped: day };
};

// --- Zählen im Match ---------------------------------------------------------

/** Nur hier ist die Summe einer Aufnahme das, was wirklich in der Scheibe steckt. */
const PLAIN: readonly ModeId[] = ['x01', 'practice', 'countup'];

/** Die eigene laufende Aufnahme. Beim Vorspulen ist der Stand des Matches schon weiter, deshalb wird mitgeschrieben. */
export interface ErrandRun {
  seat: Seat;
  plain: boolean;
  darts: ScoredDart[];
}

/** `null`, wenn der Besitzer nicht mitspielt oder nur übt. */
export const startErrands = (state: MatchState): ErrandRun | null => {
  const seat = state.seats.findIndex(({ profile }) => profile === 'owner');
  if (seat < 0 || state.format.mode === 'drill') return null;
  const midVisit = state.seat === seat && ['aiming', 'flight', 'landed'].includes(state.phase);
  return { seat, plain: PLAIN.includes(state.format.mode), darts: midVisit ? state.visitDarts : [] };
};

export interface Finished {
  errand: Errand;
  coins: number;
}

const stepsOf = (errand: Errand, run: ErrandRun, effect: FlowEffect, state: MatchState): number => {
  if (effect.t === 'dartScored') return errand.dart?.(effect.dart, effect.verdict.kind === 'checkout') ? 1 : 0;
  if (effect.t === 'visitClosed') return run.plain && errand.visit?.({ darts: run.darts, score: effect.score, bust: effect.bust }) ? 1 : 0;
  return effect.t === 'matchWon' && state.seats.length > 1 && errand.win?.(state) ? 1 : 0;
};

const advance = (errands: ErrandState, stepsFor: (errand: Errand) => number): { errands: ErrandState; finished: Finished[] } => {
  const finished: Finished[] = [];
  const done = { ...errands.done };
  let changed = false;
  const open = errands.open.flatMap((entry) => {
    const errand = errandById(entry.id);
    const steps = errand ? stepsFor(errand) : 0;
    if (!errand || steps === 0) return [entry];
    changed = true;
    const n = entry.n + steps;
    if (n < errand.target) return [{ ...entry, n }];
    const times = done[errand.from] ?? 0;
    finished.push({ errand, coins: payOf(errand, times) });
    done[errand.from] = times + 1;
    return [];
  });
  return { errands: changed ? { ...errands, open, done } : errands, finished };
};

/** Eine zu Ende gespielte Partie am Spielautomaten. Bucht Fortschritt und Lohn und nennt, was fertig ist. */
export const bookArcadeErrands = (save: Pick<SaveV2, 'errands' | 'wallet'>, id: MachineId, points: number): Finished[] => {
  if (!save.errands) return [];
  const { errands, finished } = advance(save.errands, (errand) => (errand.arcade?.(id, points) ? 1 : 0));
  save.errands = errands;
  save.wallet.coins += finished.reduce((sum, { coins }) => sum + coins, 0);
  return finished;
};

/** Ein Effekt des Ablaufs. `errands` ist derselbe Stand, wenn sich nichts getan hat. */
export const countErrands = (save: Pick<SaveV2, 'errands'>, run: ErrandRun, effect: FlowEffect, state: MatchState): { run: ErrandRun; errands: ErrandState; finished: Finished[] } => {
  const errands = errandsOf(save);
  if (!('seat' in effect) || effect.seat !== run.seat) return { run, errands, finished: [] };
  const seen = effect.t === 'dartScored' ? { ...run, darts: [...run.darts, effect.dart] } : run;
  const next = effect.t === 'visitClosed' ? { ...run, darts: [] } : seen;
  const { errands: after, finished } = advance(errands, (errand) => stepsOf(errand, seen, effect, state));
  return { run: next, errands: after, finished };
};

export const parseErrands = (value: unknown): ErrandState => {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), 1e6) : 0);
  const seen = new Set<string>();
  const open = (Array.isArray(raw.open) ? raw.open : []).flatMap((entry: unknown) => {
    const { id, n } = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {};
    const errand = typeof id === 'string' ? errandById(id) : undefined;
    // Je Gast nur einer, sonst zahlte derselbe Auftrag doppelt.
    if (!errand || seen.has(errand.from)) return [];
    seen.add(errand.from);
    return [{ id: errand.id, n: Math.min(count(n), errand.target - 1) }];
  });
  const done = typeof raw.done === 'object' && raw.done !== null ? (raw.done as Record<string, unknown>) : {};
  const guests = new Set(ERRANDS.map(({ from }) => from));
  return { open: open.slice(0, MAX_ERRANDS + 1), ...(typeof raw.swapped === 'string' && raw.swapped.length === 10 && { swapped: raw.swapped }), done: Object.fromEntries(Object.entries(done).filter(([who]) => guests.has(who)).map(([who, n]) => [who, count(n)])) };
};
