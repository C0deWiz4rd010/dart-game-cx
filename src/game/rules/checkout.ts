import { ALL_FIELDS, fieldById, type Field, type FieldId } from './board';
import { closesLeg, type OutRule } from './x01';

/** Schlussregel, auf Wunsch nur mit ungeraden Zahlen. Bull zählt als 25 und ist damit ungerade. */
export type AimRule = OutRule | `odd:${OutRule}`;
export const isOddField = (id: FieldId): boolean => (fieldById(id).segment ?? 25) % 2 === 1;
const isOdd = (out: AimRule): boolean => out.startsWith('odd:');
export const outOf = (out: AimRule): OutRule => (isOdd(out) ? out.slice(4) : out) as OutRule;

export interface CheckoutRoute {
  darts: readonly FieldId[];
  /** Nur zum Vergleich von Wegen: weniger Darts sind immer billiger, danach zählt die Bequemlichkeit. */
  cost: number;
}

const DART_COST = 10_000;
/** Ein knapp verfehltes Triple oder Doppel landet meist im Einfachfeld. Lässt das kein Finish mehr zu, ist der Weg riskant. */
const NO_FALLBACK_COST = 100;
const MAX_VISIT = 180;

/** Beliebte Schlussdoppel zuerst. Gut ist, was sich nach einem Treffer ins Einfachfeld weiter halbieren lässt. */
const DOUBLE_TIERS: readonly (readonly number[])[] = [
  [20, 16],
  [8],
  [12, 18],
  [10],
  [4],
  [14, 6, 2],
  [19, 17, 15, 13, 11],
  [9, 7, 5, 3],
  [1]
];

/** Reihenfolge entscheidet bei gleichen Kosten: erst die hohen Triples, dann Einfachfelder, Doppel nur als Notlösung. */
const TARGETS: readonly Field[] = (['triple', 'single', 'outerBull', 'double', 'bull'] as const).flatMap((ring) =>
  ALL_FIELDS.filter((f) => f.ring === ring).sort((a, b) => b.score - a.score)
);

/** Hohe Zahlen sind bevorzugt, weil dort auch ein Treffer daneben noch Punkte bringt. */
const aimCost = (field: Field, finishes: boolean): number => {
  const segment = field.segment ?? 0;
  if (finishes && field.ring === 'double') return 20 * DOUBLE_TIERS.findIndex((tier) => tier.includes(segment));
  switch (field.ring) {
    case 'single':
      return 20 - segment;
    case 'triple':
      return 60 + 8 * (20 - segment);
    case 'double':
      return 300 + 8 * (20 - segment);
    case 'outerBull':
      return 160;
    default:
      return 340;
  }
};

/** Was es kostet, mit diesem Feld anzufangen, und wie es danach weitergeht. `null`, wenn es so nicht reicht. */
const opening = (field: Field, rest: number, dartsLeft: number, out: AimRule): CheckoutRoute | null => {
  if (isOdd(out) && !isOddField(field.id)) return null;
  const after = rest - field.score;
  const finishes = after === 0 && closesLeg({ fieldId: field.id, isDouble: field.isDouble }, outOf(out));
  const next = finishes ? null : bestRoute(after, dartsLeft - 1, out);
  if (!finishes && !next) return null;
  const single = field.ring === 'single' || field.ring === 'outerBull' ? null : fieldById(`S${field.segment}`);
  const risk = single && !canFinish(rest - single.score, dartsLeft - 1, out) ? NO_FALLBACK_COST : 0;
  return { darts: [field.id, ...(next?.darts ?? [])], cost: DART_COST + aimCost(field, finishes) + (next?.cost ?? 0) + risk };
};

const routes = new Map<string, CheckoutRoute | null>();

const search = (rest: number, dartsLeft: number, out: AimRule): CheckoutRoute | null => {
  let best: CheckoutRoute | null = null;
  for (const field of TARGETS) {
    const route = opening(field, rest, dartsLeft, out);
    if (route && (!best || route.cost < best.cost)) best = route;
  }
  return best;
};

/** Bester Weg auf null mit höchstens `dartsLeft` Darts, sonst `null`. */
export const bestRoute = (rest: number, dartsLeft: number, out: AimRule): CheckoutRoute | null => {
  if (rest < 1 || rest > MAX_VISIT || dartsLeft < 1) return null;
  const key = `${out}:${dartsLeft}:${rest}`;
  let route = routes.get(key);
  if (route === undefined) {
    route = search(rest, dartsLeft, out);
    routes.set(key, route);
  }
  return route;
};

/** Alle Felder, mit denen es genauso schnell geht wie auf dem besten Weg, die bequemsten zuerst. */
export const openings = (rest: number, dartsLeft: number, out: AimRule): FieldId[] => {
  const best = bestRoute(rest, dartsLeft, out);
  if (!best) return [];
  return TARGETS.flatMap((field) => opening(field, rest, best.darts.length, out) ?? [])
    .sort((a, b) => a.cost - b.cost)
    .map(({ darts }) => darts[0]);
};

export const canFinish = (rest: number, dartsLeft: number, out: AimRule): boolean => bestRoute(rest, dartsLeft, out) !== null;

/** Ein einziger Dart kann beenden. Grundlage für die Finish-Quote. */
export const isFinishDart = (rest: number, out: AimRule): boolean => canFinish(rest, 1, out);

/**
 * Einfachfeld, das für den nächsten Dart das bequemste Finish stehen lässt, sonst `null`.
 * Über 60 bliebe beim Einfach-Out nur ein Triple oder Doppel, da bringen Punkte mehr als ein Wurf auf die 1.
 */
export const setupTarget = (rest: number, out: AimRule): FieldId | null => {
  if (outOf(out) === 'single' && rest > 60) return null;
  let best: { id: FieldId; cost: number } | null = null;
  for (const field of TARGETS) {
    if (field.ring !== 'single' && field.ring !== 'outerBull') continue;
    if (isOdd(out) && !isOddField(field.id)) continue;
    const next = bestRoute(rest - field.score, 1, out);
    if (!next) continue;
    const cost = aimCost(field, false) + next.cost;
    if (!best || cost < best.cost) best = { id: field.id, cost };
  }
  return best?.id ?? null;
};
