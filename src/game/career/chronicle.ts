import { playerLevel, rpgOf } from '../rpg/player';
import type { SaveV2 } from '../save/schema';
import { daysBetween, mondayOf } from '../systems/day';
import type { FieldStats } from './fieldStats';
import type { Tally } from './stats';

/** Was an einem Match besonders war, das Größte zuerst. */
export const STAMPS = ['cup', 'league', 'max', 'finish', 'turn'] as const;
export type Stamp = (typeof STAMPS)[number];

/** Ein Eintrag im Matchbuch. */
export interface MatchNote {
  day: string;
  /** Format wie bei den Bestwerten, etwa `x01:501:double`. */
  mode: string;
  /** Kennung der Figur, `null` bei Mitspielern am selben Gerät. */
  vs: string | null;
  /** Name, wenn es keine Kennung gibt. */
  name?: string;
  won: boolean;
  /** Gewonnene Abschnitte, die eigenen zuerst. */
  legs?: [number, number];
  /** Eigener Schnitt, nur aus X01. */
  avg?: number;
  stamp?: Stamp;
}

/** Montag, Darts, Punkte, Darts aufs Finish, Finishes, gezielte Doppel, getroffene Doppel. Kurz, weil 26 davon im Spielstand liegen. */
export type Week = [monday: string, darts: number, points: number, tries: number, finishes: number, aimed: number, made: number];

export const MARKS = ['level', 'set', 'cup', 'crown'] as const;
export interface Mark {
  week: string;
  kind: (typeof MARKS)[number];
  /** Stufe, Set oder Zahl der Pokale. */
  value: string;
}

export interface Chronicle {
  matches: MatchNote[];
  weeks: Week[];
  marks: Mark[];
  /** Stand beim letzten Match. Daran sieht man, was seitdem neu ist. */
  seen?: { level: number; set: string; cups: number; crowns?: number };
}

export const WEEKS_KEPT = 26;
const MATCHES_KEPT = 40;
const MARKS_KEPT = 12;

/** Zählt in die Woche dieses Tages. Nach einer verstellten Uhr bleibt die Reihe trotzdem sortiert. */
const addWeek = (weeks: readonly Week[], day: string, [darts, points, tries, finishes, aimed, made]: readonly [number, number, number, number, number, number]): Week[] => {
  const monday = mondayOf(day);
  const old = weeks.find(([start]) => start === monday) ?? [monday, 0, 0, 0, 0, 0, 0];
  const next: Week = [monday, old[1] + darts, old[2] + points, old[3] + tries, old[4] + finishes, old[5] + aimed, old[6] + made];
  return [...weeks.filter(([start]) => start !== monday), next].sort(([a], [b]) => a.localeCompare(b)).slice(-WEEKS_KEPT);
};

/** Ohne Chronik beginnt sie mit den Legs, die schon im Protokoll stehen. */
export const chronicleOf = ({ chronicle, tuningLog }: Pick<SaveV2, 'chronicle' | 'tuningLog'>): Chronicle =>
  chronicle ?? { matches: [], marks: [], weeks: tuningLog.reduce<Week[]>((weeks, { day, darts, points }) => (isDay(day) ? addWeek(weeks, day, [darts, points, 0, 0, 0, 0]) : weeks), []) };

const total = (list: FieldStats['aimed']): number => Object.values(list).reduce((sum, n) => sum + n, 0);

/** Nach jeder Buchung. Schnitt und Finish stammen nur aus X01, die Doppel aus allen Spielen. */
export const withTally = (chronicle: Chronicle, day: string, { stats, fields }: Pick<Tally, 'stats' | 'fields'>): Chronicle => {
  const sums = [stats.darts, stats.points, stats.checkoutDarts, stats.checkouts, total(fields.aimed), total(fields.made)] as const;
  return sums.every((n) => n === 0) ? chronicle : { ...chronicle, weeks: addWeek(chronicle.weeks, day, sums) };
};

/** Am Ende eines Matches: ins Buch damit, und was seit dem letzten neu ist, wird zur Marke. */
export const withNote = (save: SaveV2, note: MatchNote): Chronicle => {
  const chronicle = chronicleOf(save);
  const seen = { level: playerLevel(rpgOf(save)).level, set: save.owner.dart.barrelId, cups: save.career.cupsWon, ...(save.career.crownsWon && { crowns: save.career.crownsWon }) };
  const old = chronicle.seen ?? seen;
  const week = mondayOf(note.day);
  const fresh: Mark[] = [
    ...(seen.level > old.level ? [{ week, kind: 'level' as const, value: String(seen.level) }] : []),
    ...(seen.set !== old.set ? [{ week, kind: 'set' as const, value: seen.set }] : []),
    ...(seen.cups > old.cups ? [{ week, kind: 'cup' as const, value: String(seen.cups) }] : []),
    ...((seen.crowns ?? 0) > (old.crowns ?? 0) ? [{ week, kind: 'crown' as const, value: String(seen.crowns) }] : [])
  ];
  // Je Woche und Art reicht die letzte Marke.
  const kept = chronicle.marks.filter((mark) => !fresh.some(({ kind }) => kind === mark.kind && week === mark.week));
  return { ...chronicle, matches: [...chronicle.matches, note].slice(-MATCHES_KEPT), marks: [...kept, ...fresh].slice(-MARKS_KEPT), seen };
};

// --- Auswertung --------------------------------------------------------------

export const MEASURES = ['average', 'finish', 'double'] as const;
export type Measure = (typeof MEASURES)[number];

/** Darunter sagt eine Woche nichts aus. */
const ENOUGH: Record<Measure, number> = { average: 30, finish: 6, double: 6 };

export interface WeekPoint {
  week: string;
  /** Wochen seit der ersten gezeigten. */
  at: number;
  value: number;
}

const read = ([, darts, points, tries, finishes, aimed, made]: Week, measure: Measure): [of: number, value: number] =>
  measure === 'average' ? [darts, (3 * points) / darts] : measure === 'finish' ? [tries, finishes / tries] : [aimed, made / aimed];

export const weeksBetween = (later: string, earlier: string): number => Math.round(daysBetween(later, earlier) / 7);

/** Die letzten 26 Kalenderwochen bis heute. Wochen ohne genug Darts fehlen, die Lücke bleibt sichtbar. */
export const weekCurve = ({ weeks }: Chronicle, measure: Measure, today: string): WeekPoint[] => {
  const now = mondayOf(today);
  const good = weeks.filter((week) => read(week, measure)[0] >= ENOUGH[measure] && weeksBetween(now, week[0]) < WEEKS_KEPT);
  return good.map((week) => ({ week: week[0], at: weeksBetween(week[0], good[0][0]), value: read(week, measure)[1] }));
};

export type Shape = 'over' | 'usual' | 'under';
const RECENT = 5;
/** Punkte im Schnitt, ab denen es nicht mehr nur Tagesform ist. */
const CLEAR = 2;

export interface Form {
  /** Die letzten fünf Ergebnisse, das neueste zuletzt. */
  last: boolean[];
  /** Vergleich im zuletzt gespielten X01-Format, erst mit genug Matches. */
  shape: { is: Shape; now: number; usual: number; mode: string } | null;
}

export const formOf = ({ matches }: Chronicle): Form => {
  const last = matches.slice(-RECENT).map(({ won }) => won);
  const scored = matches.filter((note): note is MatchNote & { avg: number } => note.avg !== undefined);
  const mode = scored[scored.length - 1]?.mode;
  const same = scored.filter((note) => note.mode === mode).map(({ avg }) => avg);
  const mean = (list: number[]): number => list.reduce((sum, n) => sum + n, 0) / list.length;
  if (mode === undefined || same.length < 2 * RECENT) return { last, shape: null };
  const [now, usual] = [mean(same.slice(-RECENT)), mean(same.slice(0, -RECENT))];
  return { last, shape: { is: now - usual >= CLEAR ? 'over' : usual - now >= CLEAR ? 'under' : 'usual', now, usual, mode } };
};

// --- Lesen -------------------------------------------------------------------

const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 1e9;
const asObject = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const parseNote = (value: unknown): MatchNote | null => {
  const { day, mode, vs, name, won, legs, avg, stamp } = asObject(value);
  if (!isDay(day) || typeof mode !== 'string' || typeof won !== 'boolean') return null;
  return {
    day,
    mode: mode.slice(0, 40),
    vs: typeof vs === 'string' ? vs.slice(0, 24) : null,
    ...(typeof name === 'string' && { name: name.slice(0, 40) }),
    won,
    ...(Array.isArray(legs) && legs.length === 2 && legs.every(isCount) && { legs: [legs[0], legs[1]] as [number, number] }),
    ...(typeof avg === 'number' && avg >= 0 && avg <= 180 && { avg }),
    ...(STAMPS.includes(stamp as Stamp) && { stamp: stamp as Stamp })
  };
};

export const parseChronicle = (value: unknown): Chronicle => {
  const raw = asObject(value);
  const seen = asObject(raw.seen);
  return {
    matches: asList(raw.matches).map(parseNote).filter((note): note is MatchNote => note !== null).slice(-MATCHES_KEPT),
    weeks: asList(raw.weeks).filter((week): week is Week => Array.isArray(week) && week.length === 7 && isDay(week[0]) && week.slice(1).every(isCount)).slice(-WEEKS_KEPT),
    marks: asList(raw.marks)
      .map(asObject)
      .flatMap(({ week, kind, value: what }) => (isDay(week) && MARKS.includes(kind as Mark['kind']) && typeof what === 'string' ? [{ week, kind: kind as Mark['kind'], value: what.slice(0, 24) }] : []))
      .slice(-MARKS_KEPT),
    ...(isCount(seen.level) && typeof seen.set === 'string' && isCount(seen.cups) && { seen: { level: seen.level, set: seen.set.slice(0, 24), cups: seen.cups, ...(isCount(seen.crowns) && { crowns: seen.crowns }) } })
  };
};
