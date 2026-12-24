import { BOARD_MM, MISS_FIELD, fieldAt, wireDistance, type Field, type PointMm } from '../rules/board';
import type { Rng } from '../rules/rng';
import type { ThrowBreakdown } from './resolveThrow';

export interface Settled {
  /** `off` = neben der Scheibe. Abpraller und `off` verbrauchen den Dart und zählen 0. */
  kind: 'stuck' | 'bounce' | 'off';
  field: Field;
  score: number;
  point: PointMm;
}

export interface SettledThrow {
  aim: PointMm;
  settled: Settled;
  flightMs: number;
  /** `null` bei der KI. */
  breakdown: ThrowBreakdown | null;
}

const WIRE_HIT_MM = 0.8;
const BOUNCE_CHANCE = 0.2;
const WIRE_GAP_MM = 1;
export const DART_GAP_MM = 5;
const SEARCH_MM = 24;

/** Nächster freier Punkt im selben Feld mit Abstand zu Drähten und steckenden Darts. */
const nearestFree = (raw: PointMm, field: Field, stuck: readonly PointMm[]): PointMm => {
  const free = (p: PointMm): boolean =>
    fieldAt(p) === field &&
    wireDistance(p) >= WIRE_GAP_MM &&
    stuck.every((other) => Math.hypot(p.x - other.x, p.y - other.y) >= DART_GAP_MM);
  if (free(raw)) return raw;
  for (let r = 0.25; r <= SEARCH_MM; r += 0.25) {
    const steps = Math.max(12, Math.ceil(r * 12));
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const p = { x: raw.x + Math.cos(a) * r, y: raw.y + Math.sin(a) * r };
      if (free(p)) return p;
    }
  }
  return raw;
};

/** Gilt für Mensch und KI. Zieht in jedem Fall genau eine Zufallszahl. */
export const settleLanding = (raw: PointMm, stuck: readonly PointMm[], o: { bounce: boolean }, rng: Rng): Settled => {
  const roll = rng.next();
  if (Math.hypot(raw.x, raw.y) > BOARD_MM.edge) return { kind: 'off', field: MISS_FIELD, score: 0, point: raw };
  const field = fieldAt(raw);
  if (o.bounce && wireDistance(raw) <= WIRE_HIT_MM && roll < BOUNCE_CHANCE) {
    return { kind: 'bounce', field, score: 0, point: raw };
  }
  return { kind: 'stuck', field, score: field.score, point: nearestFree(raw, field, stuck) };
};
