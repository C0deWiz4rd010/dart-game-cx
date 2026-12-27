import { BOARD_MM, MISS_FIELD, SOFT, fieldAt, wireDistance, type BoardId, type Field, type PointMm } from '../rules/board';
import { nearestHole } from '../rules/holes';
import type { Rng } from '../rules/rng';
import type { ThrowBreakdown } from './resolveThrow';

export interface Settled {
  /** `off` = neben der Scheibe. Abpraller und `off` verbrauchen den Dart und zählen 0. */
  kind: 'stuck' | 'bounce' | 'off';
  field: Field;
  score: number;
  point: PointMm;
  /** Nur am Automaten: über den Steg ins Loch gerutscht. */
  slid?: true;
  /** Ohne Magnetspitze wäre er abgeprallt. */
  held?: true;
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

/** Kunststoffspitzen prallen öfter ab als Stahl, dafür nur von den Stegen. */
const BAR_HIT_MM = SOFT.mm.wireWidth / 2 + 0.2;
const BAR_BOUNCE_CHANCE = 0.18;

/**
 * Der Automat wertet das Loch, in dem die Spitze steckt. Neben dem Steg bleibt sie im selben Feld,
 * auf dem Steg rutscht sie ins nächste Loch, egal auf welcher Seite. Rund um die Felder steckt sie im Schaumstoff.
 */
const settleInHole = (raw: PointMm, stuck: readonly PointMm[], bounce: number, roll: number): Settled => {
  const field = SOFT.fieldAt(raw);
  const onBar = SOFT.wireDistance(raw) <= BAR_HIT_MM;
  if (onBar && roll < BAR_BOUNCE_CHANCE * bounce) return { kind: 'bounce', field, score: 0, point: raw };
  const outside = field === MISS_FIELD;
  const held = onBar && roll < BAR_BOUNCE_CHANCE && bounce > 0;
  if (outside && !onBar) return { kind: 'stuck', field, score: 0, point: raw };
  const hole = nearestHole(raw, stuck, DART_GAP_MM, onBar ? null : field) ?? nearestHole(raw, [], 0, field);
  if (!hole) return { kind: 'stuck', field, score: field.score, point: raw };
  return { kind: 'stuck', field: hole.field, score: hole.field.score, point: { x: hole.x, y: hole.y }, ...(onBar && { slid: true as const }), ...(held && { held: true as const }) };
};

/** Gilt für Mensch und KI. Zieht in jedem Fall genau eine Zufallszahl. */
export const settleLanding = (raw: PointMm, stuck: readonly PointMm[], o: { bounce: boolean; board?: BoardId; /** Faktor auf die Häufigkeit. */ bounceTimes?: number }, rng: Rng): Settled => {
  const roll = rng.next();
  const bounce = o.bounce ? (o.bounceTimes ?? 1) : 0;
  if (o.board === 'soft' && Math.hypot(raw.x, raw.y) <= SOFT.mm.edge) return settleInHole(raw, stuck, bounce, roll);
  if (Math.hypot(raw.x, raw.y) > BOARD_MM.edge) return { kind: 'off', field: MISS_FIELD, score: 0, point: raw };
  const field = fieldAt(raw);
  const onWire = wireDistance(raw) <= WIRE_HIT_MM;
  if (onWire && roll < BOUNCE_CHANCE * bounce) return { kind: 'bounce', field, score: 0, point: raw };
  const held = onWire && roll < BOUNCE_CHANCE && bounce > 0;
  return { kind: 'stuck', field, score: field.score, point: nearestFree(raw, field, stuck), ...(held && { held: true as const }) };
};
