import type { Settled } from '../throw/settleLanding';
import { MISS_FIELD, fieldById, type FieldId } from './board';

/** `master` erlaubt zum Schluss Doppel und Triple. */
export type OutRule = 'single' | 'double' | 'master';

export interface ScoredDart {
  /** Gewertetes Feld, bei Abprallern also MISS. */
  fieldId: FieldId;
  points: number;
  isDouble: boolean;
  bounced: boolean;
  /** Der Modus wertet ihn als Fehlwurf, auch wenn er in der Scheibe steckt. */
  missed?: true;
}

/** Steckt der Dart in einem Feld? Viele Automatenspiele geben für ein Triple keine Punkte, getroffen ist es trotzdem. */
export const isInField = ({ fieldId, bounced }: ScoredDart): boolean => !bounced && fieldById(fieldId).score > 0;

/** Daneben, abgeprallt oder für den Modus falsch. */
export const isMissed = (dart: ScoredDart): boolean => dart.missed === true || !isInField(dart);

export interface X01Config {
  /** Üblich sind 170, 301 und 501, mit Vorgabe ist jeder positive Rest erlaubt. */
  start: number;
  out: OutRule;
  /** Punkte zählen erst ab dem ersten Doppel. */
  in?: 'double';
}

export interface X01Visit {
  startRest: number;
  rest: number;
  darts: readonly ScoredDart[];
}

export type BustReason = 'over' | 'restOne' | 'noDouble' | 'noMaster';
export type DartVerdict = { kind: 'scored' } | { kind: 'bust'; reason: BustReason } | { kind: 'checkout' };

export const DARTS_PER_VISIT = 3;

export const toScoredDart = (s: Settled): ScoredDart => {
  const field = s.kind === 'stuck' ? s.field : MISS_FIELD;
  return { fieldId: field.id, points: field.score, isDouble: field.isDouble, bounced: s.kind === 'bounce' };
};

export const beginVisit = (rest: number): X01Visit => ({ startRest: rest, rest, darts: [] });

/** Dieses Feld darf das Leg beenden. */
export const closesLeg = ({ fieldId, isDouble }: Pick<ScoredDart, 'fieldId' | 'isDouble'>, out: OutRule): boolean =>
  out === 'single' || isDouble || (out === 'master' && fieldId.startsWith('T'));

const judge = (rest: number, dart: ScoredDart, out: OutRule): DartVerdict => {
  if (rest < 0) return { kind: 'bust', reason: 'over' };
  if (rest === 0) return closesLeg(dart, out) ? { kind: 'checkout' } : { kind: 'bust', reason: out === 'master' ? 'noMaster' : 'noDouble' };
  // Mit Doppel- und Master-Out ist Rest 1 nicht mehr zu beenden.
  return rest === 1 && out !== 'single' ? { kind: 'bust', reason: 'restOne' } : { kind: 'scored' };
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
