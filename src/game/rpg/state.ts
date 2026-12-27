import { parsePrint, type FlightPrint } from '../darts/print';
import { partById, NO_PARTS, PART_KINDS, type Parts } from './parts';
import { parseWear, type Wear } from './road';
import { STYLE_IDS, type StyleId } from './style';

export const STAT_IDS = ['precision', 'stability', 'speed', 'forgiveness'] as const;
export type StatId = (typeof STAT_IDS)[number];

export const SKILL_IDS = ['auge', 'ruhe', 'arm', 'timing', 'nerven', 'ausdauer'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export const FINISH_IDS = ['gold', 'schwarzchrom', 'anlauf', 'kupfer', 'perlmutt', 'holz', 'lack'] as const;
export type FinishId = (typeof FINISH_IDS)[number];

export const TRAIT_IDS = ['zweiterAtem', 'magnetisch', 'fruehstarter', 'schlussakt', 'bullenauge', 'doppelnase', 'dauerlaeufer', 'gluecksbringer'] as const;
export type TraitId = (typeof TRAIT_IDS)[number];

/** Was der Spieler aus einem Dart-Set gemacht hat. Die Stufe selbst folgt aus der Statistik. */
export interface SetGear {
  /** Verteilte Schliffpunkte. */
  polish: StatId[];
  finish: FinishId | null;
  trait: TraitId | null;
  parts: Parts;
  /** Eigener Druck auf dem Flight. */
  print?: FlightPrint;
  /** Zwei gespeicherte Zusammenstellungen. */
  saved: [Parts | null, Parts | null];
}

/** Woran die letzten Würfe scheiterten, alte zählen immer weniger. Danach richtet sich Lottes Rat. */
export interface Faults {
  throws: number;
  spread: number;
  sway: number;
  timing: number;
  finish: number;
  tired: number;
}

export interface RpgState {
  /** Erfahrung des Spielers. */
  xp: number;
  /** Übungspunkte je Fertigkeit, daraus folgt der Wert von 0 bis 6. */
  skills: Record<SkillId, number>;
  /** Beste Sterne je Übung. */
  stars: Record<SkillId, number>;
  /** Übungen an diesem Tag. */
  practice: { day: string; count: number; extra?: number };
  /** Lokalrunden an diesem Tag. */
  round?: { day: string; count: number };
  talents: string[];
  /** Gewählter Spielstil. */
  style?: StyleId;
  sets: Record<string, SetGear>;
  faults?: Faults;
  /** Angelegtes und Gezeigtes. */
  wear?: Wear;
  /** Legs, die man unter großem Druck zugemacht hat. */
  iced?: number;
  /** Stand bei der letzten Feier. Daran sieht man, was seitdem besser geworden ist. */
  handed?: Handed;
}

export interface Handed {
  level: number;
  /** Fertigkeiten in der Reihenfolge von `SKILL_IDS`. */
  skills: number[];
  average: number | null;
}

const parseHanded = (value: unknown): Handed => {
  const raw = asRecord(value);
  const skills = Array.isArray(raw.skills) ? raw.skills : [];
  return { level: Math.round(asNumber(raw.level, 30)), skills: SKILL_IDS.map((_, i) => Math.round(asNumber(skills[i], 6))), average: typeof raw.average === 'number' ? asNumber(raw.average, 180) : null };
};

const bySkill = (read: (id: SkillId) => number): Record<SkillId, number> => Object.fromEntries(SKILL_IDS.map((id) => [id, read(id)])) as Record<SkillId, number>;

export const emptyGear = (): SetGear => ({ polish: [], finish: null, trait: null, parts: { ...NO_PARTS }, saved: [null, null] });

export const emptyRpg = (xp = 0): RpgState => ({ xp, skills: bySkill(() => 0), stars: bySkill(() => 0), practice: { day: '', count: 0 }, talents: [], sets: {} });

const asRecord = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const asNumber = (value: unknown, max: number): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0);
const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null => list.find((entry) => entry === value) ?? null;

const parseParts = (value: unknown): Parts => {
  const raw = asRecord(value);
  const parts = { ...NO_PARTS };
  for (const kind of PART_KINDS) {
    const part = typeof raw[kind] === 'string' ? partById(raw[kind]) : null;
    if (part?.kind === kind) parts[kind] = part.id;
  }
  return parts;
};

const parseGear = (value: unknown): SetGear => {
  const raw = asRecord(value);
  const saved = Array.isArray(raw.saved) ? raw.saved : [];
  const print = parsePrint(raw.print);
  return {
    ...(print && { print }),
    polish: (Array.isArray(raw.polish) ? raw.polish : []).flatMap((id) => oneOf(id, STAT_IDS) ?? []).slice(0, 4),
    finish: oneOf(raw.finish, FINISH_IDS),
    trait: oneOf(raw.trait, TRAIT_IDS),
    parts: parseParts(raw.parts),
    saved: [saved[0] ? parseParts(saved[0]) : null, saved[1] ? parseParts(saved[1]) : null]
  };
};

const parseFaults = (value: unknown): Faults => {
  const raw = asRecord(value);
  const read = (key: keyof Faults): number => asNumber(raw[key], 1e6);
  return { throws: read('throws'), spread: read('spread'), sway: read('sway'), timing: read('timing'), finish: read('finish'), tired: read('tired') };
};

/** Jedes Feld wird für sich gelesen. Ein kaputtes nimmt die anderen nicht mit. */
export const parseRpg = (value: unknown): RpgState => {
  const raw = asRecord(value);
  const [skills, stars, practice, round] = [asRecord(raw.skills), asRecord(raw.stars), asRecord(raw.practice), asRecord(raw.round)];
  const style = oneOf(raw.style, STYLE_IDS);
  const sets: RpgState['sets'] = {};
  for (const [id, gear] of Object.entries(asRecord(raw.sets))) if (id !== '__proto__') sets[id] = parseGear(gear);
  return {
    xp: Math.round(asNumber(raw.xp, 1e9)),
    skills: bySkill((id) => asNumber(skills[id], 1e4)),
    stars: bySkill((id) => Math.round(asNumber(stars[id], 3))),
    practice: { day: typeof practice.day === 'string' ? practice.day.slice(0, 10) : '', count: Math.round(asNumber(practice.count, 1e4)), ...(practice.extra !== undefined && { extra: Math.round(asNumber(practice.extra, 1e4)) }) },
    ...(raw.round !== undefined && { round: { day: typeof round.day === 'string' ? round.day.slice(0, 10) : '', count: Math.round(asNumber(round.count, 1e3)) } }),
    talents: [...new Set((Array.isArray(raw.talents) ? raw.talents : []).filter((id): id is string => typeof id === 'string'))].slice(0, 20),
    sets,
    ...(style && { style }),
    ...(raw.faults !== undefined && { faults: parseFaults(raw.faults) }),
    ...(raw.wear !== undefined && { wear: parseWear(raw.wear) }),
    ...(raw.iced !== undefined && { iced: Math.round(asNumber(raw.iced, 1e6)) }),
    ...(raw.handed !== undefined && { handed: parseHanded(raw.handed) })
  };
};
