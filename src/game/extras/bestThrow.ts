import type { FlowEffect, Seat } from '../flow/matchFlow';
import { boardOf, fieldById, type BoardId, type PointMm } from '../rules/board';

/** Der schönste eigene Wurf eines Tages, genug, um ihn noch einmal fliegen zu lassen. */
export interface BestThrow {
  day: string;
  board: BoardId;
  field: string;
  x: number;
  y: number;
  worth: number;
  set: string;
  /** Hat ein Leg beendet. */
  finish: boolean;
}

const RING_WORTH: Partial<Record<ReturnType<typeof fieldById>['ring'], number>> = { triple: 40, bull: 60, double: 25, outerBull: 15 };
/** Ein Wurf, der ein Leg beendet, schlägt fast alles, auf einem einfachen Feld halb so viel. */
const FINISH_WORTH = 50;
/** Bis hierher zählt es als Mitte des Feldes. */
const CENTRE_MM = 8;

/** Je Feld und Nähe zu seiner Mitte. `null` für Würfe, die man nicht noch einmal sehen will. */
export const throwWorth = (board: BoardId, field: string, { x, y }: PointMm, finish: boolean): number | null => {
  const { ring, score } = fieldById(field);
  const base = RING_WORTH[ring];
  if (base === undefined && !finish) return null;
  const centre = boardOf({ board }).aimPoint(field);
  const near = Math.max(0, 1 - Math.hypot(x - centre.x, y - centre.y) / CENTRE_MM);
  return Math.round((base ?? 0) + score / 6 + 10 * near + (finish ? (base === undefined ? FINISH_WORTH / 2 : FINISH_WORTH) : 0));
};

/** Der Wurf dieses Effekts, wenn er den bisher besten des Tages schlägt. */
export const betterThrow = (old: BestThrow | undefined, effect: FlowEffect, seat: Seat, at: { day: string; board: BoardId; set: string }): BestThrow | null => {
  if (effect.t !== 'dartScored' || effect.seat !== seat || effect.settled.settled.kind !== 'stuck') return null;
  const { field, point } = effect.settled.settled;
  const finish = effect.verdict.kind === 'checkout';
  const worth = throwWorth(at.board, field.id, point, finish);
  if (worth === null || (old && old.day === at.day && old.worth >= worth)) return null;
  return { ...at, field: field.id, x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10, worth, finish };
};

export const parseBestThrow = (value: unknown): BestThrow | undefined => {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const { day, field, x, y, worth, set } = raw;
  if (typeof day !== 'string' || typeof field !== 'string' || typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x + y) || Math.hypot(x, y) > 230) return undefined;
  try {
    fieldById(field);
  } catch {
    return undefined;
  }
  return { day: day.slice(0, 10), board: raw.board === 'soft' ? 'soft' : 'steel', field, x, y, worth: typeof worth === 'number' && Number.isFinite(worth) ? worth : 0, set: typeof set === 'string' ? set.slice(0, 40) : '', finish: raw.finish === true };
};
