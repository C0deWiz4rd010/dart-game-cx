import type { Settled } from '../throw/settleLanding';
import { MISS_FIELD, type FieldId } from './board';

export type OutRule = 'single' | 'double';

export interface ScoredDart {
  /** Gewertetes Feld, bei Abprallern also MISS. */
  fieldId: FieldId;
  points: number;
  isDouble: boolean;
  bounced: boolean;
}

export interface X01Config {
  /** Üblich sind 170, 301 und 501, mit Vorgabe ist jeder positive Rest erlaubt. */
  start: number;
  out: OutRule;
}

export interface X01Visit {
  startRest: number;
  rest: number;
  darts: readonly ScoredDart[];
}

export type BustReason = 'over' | 'restOne' | 'noDouble';
export type DartVerdict = { kind: 'scored' } | { kind: 'bust'; reason: BustReason } | { kind: 'checkout' };

export const DARTS_PER_VISIT = 3;

export const toScoredDart = (s: Settled): ScoredDart => {
  const field = s.kind === 'stuck' ? s.field : MISS_FIELD;
  return { fieldId: field.id, points: field.score, isDouble: field.isDouble, bounced: s.kind === 'bounce' };
};

export const beginVisit = (rest: number): X01Visit => ({ startRest: rest, rest, darts: [] });

const judge = (rest: number, dart: ScoredDart, out: OutRule): DartVerdict => {
  if (rest < 0) return { kind: 'bust', reason: 'over' };
  if (rest === 0) return out === 'single' || dart.isDouble ? { kind: 'checkout' } : { kind: 'bust', reason: 'noDouble' };
  // Mit Doppel-Out ist Rest 1 nicht mehr zu beenden.
  return rest === 1 && out === 'double' ? { kind: 'bust', reason: 'restOne' } : { kind: 'scored' };
};

export const applyDart = (
  cfg: X01Config,
  visit: X01Visit,
  dart: ScoredDart
): { visit: X01Visit; verdict: DartVerdict; visitOver: boolean } => {
  const rest = visit.rest - dart.points;
  const darts = [...visit.darts, dart];
  const verdict = judge(rest, dart, cfg.out);
  return {
    visit: { startRest: visit.startRest, rest: verdict.kind === 'bust' ? visit.startRest : rest, darts },
    verdict,
    visitOver: verdict.kind !== 'scored' || darts.length >= DARTS_PER_VISIT
  };
};

export const visitScore = (visit: X01Visit, verdict: DartVerdict): number =>
  verdict.kind === 'bust' ? 0 : visit.startRest - visit.rest;
