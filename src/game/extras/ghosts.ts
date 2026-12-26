import type { FlowEffect, MatchState, Seat, SeatConfig } from '../flow/matchFlow';
import { bestKey, scoreKey } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import { BOARD_MM, MISS_FIELD, fieldById } from '../rules/board';
import type { SaveV2 } from '../save/schema';
import type { SettledThrow } from '../throw/settleLanding';

/** Ein gespeicherter Wurf: Ort in Millimetern, Feld und ob er stecken blieb. */
export type GhostThrow = readonly [x: number, y: number, field: string, stuck: 0 | 1];

/** Der beste eigene Durchgang eines Formats, Wurf für Wurf. */
export interface Ghost {
  format: MatchFormat;
  throws: GhostThrow[];
  /** Punkte im Count-Up, sonst 0. Beim Leg zählen die Darts. */
  score: number;
  set: string;
  day: string;
}

/** Mehr Darts braucht niemand für sein bestes Leg. */
const MAX_THROWS = 150;
const FLIGHT_MS = 330;

/** Formate mit Geist: ein Leg X01 oder ein Count-Up. */
export const ghostKey = (format: MatchFormat): string | null =>
  format.mode === 'x01' ? bestKey(format) : format.mode === 'countup' ? scoreKey(format) : null;

export const ghostsOf = (save: Pick<SaveV2, 'ghosts'>): Record<string, Ghost> => save.ghosts ?? {};

/** Weniger Darts oder mehr Punkte. */
export const isBetter = (next: Ghost, old: Ghost | undefined): boolean =>
  !old || (next.format.mode === 'countup' ? next.score > old.score : next.throws.length < old.throws.length);

/** Der eigene laufende Abschnitt. `throws` ist `null`, wenn sein Anfang fehlt, etwa nach dem Fortsetzen. */
export interface GhostRun {
  key: string;
  seat: Seat;
  throws: GhostThrow[] | null;
}

export const startGhost = (state: MatchState): GhostRun | null => {
  const key = ghostKey(state.format);
  const seat = state.seats.findIndex(({ profile }) => profile === 'owner');
  return key === null || seat < 0 ? null : { key, seat, throws: state.unitDarts[seat] === 0 && state.phase !== 'unitEnd' ? [] : null };
};

const tenth = (value: number): number => Math.round(value * 10) / 10;

const throwOf = ({ settled }: SettledThrow): GhostThrow => [tenth(settled.point.x), tenth(settled.point.y), settled.field.id, settled.kind === 'stuck' ? 1 : 0];

/** Schreibt mit. `won` ist der fertige Durchgang, sobald er feststeht. */
export const followGhost = (run: GhostRun, effect: FlowEffect, state: MatchState): { run: GhostRun; won: Omit<Ghost, 'day' | 'set'> | null } => {
  if (effect.t === 'dartScored' && effect.seat === run.seat) return { run: { ...run, throws: run.throws && [...run.throws, throwOf(effect.settled)] }, won: null };
  const { board, start, out, in: opening, mode } = state.format;
  // Nur, was die Regeln ausmacht. Hilfen und Leg-Zahl gehören nicht dazu.
  const format: MatchFormat = { mode, legsToWin: 1, ...(start && { start }), ...(out && { out }), ...(opening && { in: opening }), ...(board && { board }) };
  const done = (score: number): Omit<Ghost, 'day' | 'set'> | null => (run.throws && run.throws.length > 0 && run.throws.length <= MAX_THROWS ? { format, throws: run.throws, score } : null);
  if (effect.t === 'unitWon' && mode === 'x01') return { run: { ...run, throws: [] }, won: effect.seat === run.seat && !effect.unfinished ? done(0) : null };
  if (effect.t === 'phase' && effect.phase === 'result' && mode === 'countup') return { run: { ...run, throws: null }, won: done((state.mode as { points: number[] }).points[run.seat]) };
  return { run, won: null };
};

export const ghostSeat = (name: string, ghost: Ghost): SeatConfig => ({ kind: 'bot', name, profile: null, rivalId: null, strengthOffset: 0, ghost: ghost.throws });

/** Der gespeicherte Wurf Nummer `index` dieses Abschnitts. `null`, wenn es keinen mehr gibt. */
export const replayThrow = (throws: readonly GhostThrow[], index: number): SettledThrow | null => {
  const entry = throws[index];
  if (!entry) return null;
  const [x, y, id, stuck] = entry;
  const point = { x, y };
  const field = Math.hypot(x, y) > BOARD_MM.edge ? MISS_FIELD : fieldById(id);
  const kind = stuck ? 'stuck' : Math.hypot(x, y) > BOARD_MM.edge ? 'off' : 'bounce';
  return { aim: point, settled: { kind, field, score: stuck ? field.score : 0, point }, flightMs: FLIGHT_MS, breakdown: null };
};

const FORMATS = ['x01', 'countup'] as const;

const parseThrows = (value: unknown): GhostThrow[] | null => {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_THROWS) return null;
  const throws: GhostThrow[] = [];
  for (const entry of value as unknown[]) {
    if (!Array.isArray(entry)) return null;
    const [x, y, id, stuck] = entry as unknown[];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x + y) || typeof id !== 'string') return null;
    try {
      fieldById(id);
    } catch {
      return null;
    }
    throws.push([x, y, id, stuck === 1 ? 1 : 0]);
  }
  return throws;
};

/** Ein beschädigter Geist verschwindet, die übrigen bleiben. */
export const parseGhosts = (value: unknown): Record<string, Ghost> => {
  const out: Record<string, Ghost> = {};
  for (const [key, entry] of Object.entries(typeof value === 'object' && value !== null ? value : {})) {
    const raw = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {};
    const format = (typeof raw.format === 'object' && raw.format !== null ? raw.format : {}) as MatchFormat;
    const throws = parseThrows(raw.throws);
    if (key === '__proto__' || !throws || !(FORMATS as readonly string[]).includes(format.mode)) continue;
    const start = ([170, 301, 501, 701] as const).find((n) => n === format.start);
    const out01 = (['single', 'double', 'master'] as const).find((rule) => rule === format.out);
    const clean: MatchFormat = { mode: format.mode, legsToWin: 1, ...(start && { start }), ...(out01 && { out: out01 }), ...(format.in === 'double' && { in: 'double' as const }), ...(format.board === 'soft' && { board: 'soft' as const }) };
    // Der Schlüssel muss zu den Regeln passen, sonst spielte der Geist etwas anderes.
    if (ghostKey(clean) !== key) continue;
    out[key] = { format: clean, throws, score: typeof raw.score === 'number' && raw.score > 0 ? Math.round(raw.score) : 0, set: typeof raw.set === 'string' ? raw.set.slice(0, 40) : '', day: typeof raw.day === 'string' ? raw.day.slice(0, 10) : '' };
  }
  return out;
};
