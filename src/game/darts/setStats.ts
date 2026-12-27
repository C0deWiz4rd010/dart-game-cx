import { STEEL, type BoardSpec } from '../rules/board';
import { toScoredDart } from '../rules/x01';
import { meantPoint } from '../throw/resolveThrow';
import type { SettledThrow } from '../throw/settleLanding';

/** Zählt, was ein Dart-Set leistet. Überworfene Aufnahmen zählen hier mit, denn der Dart hat ja getroffen. */
export interface SetStats {
  darts: number;
  points: number;
  /** Stecken geblieben, auch außerhalb der Wertung. */
  stuck: number;
  bounces: number;
  trebles: number;
  /** Darts auf den Doppelring gezielt. Das Bull zählt nur unter `bull`. */
  doublesAimed: number;
  /** Davon genau das gewünschte Doppel getroffen. */
  doublesHit: number;
  /** Inneres und äußeres Bull zusammen. */
  bull: number;
  count180: number;
  /** Gewonnene Legs. */
  legs: number;
  /** Wenigste Darts je Format, z. B. `x01:501:double`. Formate lassen sich nicht vergleichen. */
  bestLegs: Record<string, number>;
}

export const emptySetStats = (): SetStats => ({
  darts: 0,
  points: 0,
  stuck: 0,
  bounces: 0,
  trebles: 0,
  doublesAimed: 0,
  doublesHit: 0,
  bull: 0,
  count180: 0,
  legs: 0,
  bestLegs: {}
});

/** Darts und Abpraller aus allen Modi. Die X01-Zahlen reichen weiter zurück als die der Sets. */
export const thrown = ({ stats, setStats }: { stats: Record<'darts' | 'bounces', number>; setStats?: Record<string, SetStats> }, what: 'darts' | 'bounces'): number =>
  Math.max(stats[what], Object.values(setStats ?? {}).reduce((sum, set) => sum + set[what], 0));

const one = (yes: boolean): number => (yes ? 1 : 0);

export const addDart = (s: SetStats, { aim, settled, breakdown }: SettledThrow, board: BoardSpec = STEEL): SetStats => {
  const dart = toScoredDart(settled);
  const target = board.fieldAt(meantPoint(aim, breakdown));
  const { ring } = settled.field;
  const stuck = settled.kind === 'stuck';
  const onDouble = target.ring === 'double';
  return {
    ...s,
    darts: s.darts + 1,
    points: s.points + dart.points,
    stuck: s.stuck + one(stuck),
    bounces: s.bounces + one(dart.bounced),
    trebles: s.trebles + one(stuck && ring === 'triple'),
    doublesAimed: s.doublesAimed + one(onDouble),
    doublesHit: s.doublesHit + one(onDouble && dart.fieldId === target.id),
    bull: s.bull + one(stuck && (ring === 'bull' || ring === 'outerBull'))
  };
};

/** Nach jeder Aufnahme mit ihrer Wertung aufrufen. */
export const addVisit = (s: SetStats, score: number): SetStats => (score === 180 ? { ...s, count180: s.count180 + 1 } : s);

/** Für ein gewonnenes Leg. `format` ist der Schlüssel der Bestwerte oder `null`, wenn es dort keinen gibt. */
export const addLeg = (s: SetStats, darts: number, format: string | null): SetStats => ({
  ...s,
  legs: s.legs + 1,
  bestLegs: format === null ? s.bestLegs : { ...s.bestLegs, [format]: Math.min(s.bestLegs[format] ?? Infinity, darts) }
});

export const mergeSetStats = (a: SetStats, b: SetStats): SetStats => {
  const bestLegs = { ...a.bestLegs };
  for (const [format, darts] of Object.entries(b.bestLegs)) bestLegs[format] = Math.min(bestLegs[format] ?? Infinity, darts);
  return {
    darts: a.darts + b.darts,
    points: a.points + b.points,
    stuck: a.stuck + b.stuck,
    bounces: a.bounces + b.bounces,
    trebles: a.trebles + b.trebles,
    doublesAimed: a.doublesAimed + b.doublesAimed,
    doublesHit: a.doublesHit + b.doublesHit,
    bull: a.bull + b.bull,
    count180: a.count180 + b.count180,
    legs: a.legs + b.legs,
    bestLegs
  };
};

/** Anteile von 0 bis 1, `null` solange es nichts zu teilen gibt. */
export interface SetQuotes {
  pointsPerDart: number | null;
  stuck: number | null;
  bounces: number | null;
  trebles: number | null;
  doubles: number | null;
  bull: number | null;
}

export const setQuotes = (s: SetStats): SetQuotes => {
  const per = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);
  return {
    pointsPerDart: per(s.points, s.darts),
    stuck: per(s.stuck, s.darts),
    bounces: per(s.bounces, s.darts),
    trebles: per(s.trebles, s.darts),
    doubles: per(s.doublesHit, s.doublesAimed),
    bull: per(s.bull, s.darts)
  };
};

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** Kaputte Zähler werden 0, und kein Teil kann größer sein als das Ganze. */
export const parseSetStats = (value: unknown): SetStats => {
  const raw = asRecord(value);
  const count = (key: keyof SetStats, max = 1e9): number => {
    const n = raw[key];
    return typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), max) : 0;
  };
  const darts = count('darts');
  const stuck = count('stuck', darts);
  const doublesAimed = count('doublesAimed', darts);
  const bestLegs: Record<string, number> = {};
  for (const [format, best] of Object.entries(asRecord(raw.bestLegs))) {
    if (format !== '__proto__' && typeof best === 'number' && Number.isFinite(best) && best >= 1) bestLegs[format] = Math.round(best);
  }
  return {
    darts,
    points: count('points', darts * 60),
    stuck,
    bounces: count('bounces', darts - stuck),
    trebles: count('trebles', stuck),
    doublesAimed,
    doublesHit: count('doublesHit', Math.min(doublesAimed, stuck)),
    bull: count('bull', stuck),
    count180: count('count180', Math.floor(darts / 3)),
    legs: count('legs'),
    bestLegs
  };
};
