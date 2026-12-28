import type { SaveV2 } from '../save/schema';
import { isTaleTold } from '../tale/tale';
import { CUP_ROUNDS, PLAYER } from './cup';

/** Worüber der Kneipenbote eine Titelseite macht: die beiden Turniere, der Meistertitel der Liga und das Ende der Geschichte. */
export const ISSUE_KINDS = ['stadt', 'krone', 'liga', 'pfeil'] as const;
export type IssueKind = (typeof ISSUE_KINDS)[number];

/** Eine Ausgabe. Gespeichert wird nur, was war. Worte und Bild entstehen beim Aufschlagen, mit `no` immer dieselben. */
export interface Issue {
  no: number;
  day: string;
  kind: IssueKind;
  won: boolean;
  /** Letzter Gegner und das Ergebnis, eigene Legs zuerst. */
  foe?: string;
  legs?: [number, number];
  /** Wer den Pokal geholt hat, wenn man es nicht selbst war. */
  champ?: string;
  /** Runde des letzten Matches, 0 ist die erste. */
  round?: number;
  avg?: number;
  big?: number;
  /** Alle Runden bis dahin: Gegner, eigene Legs, seine Legs. */
  path?: [string, number, number][];
}

export interface PressState {
  issues: Issue[];
  /** Nummer der zuletzt aufgeschlagenen Ausgabe. */
  read: number;
}

const KEPT = 24;
const MAX_NO = 99999;

export const pressOf = ({ press }: Pick<SaveV2, 'press'>): PressState => press ?? { issues: [], read: 0 };
export const latestIssue = (save: Pick<SaveV2, 'press'>): Issue | null => {
  const { issues } = pressOf(save);
  return issues[issues.length - 1] ?? null;
};
export const isUnread = (save: Pick<SaveV2, 'press'>): boolean => (latestIssue(save)?.no ?? 0) > pressOf(save).read;

/** Der erste Triumph jeder Art bleibt für immer im Archiv, sonst gehen die ältesten zuerst. */
const trimmed = (issues: readonly Issue[]): Issue[] => {
  const firsts = new Set(ISSUE_KINDS.flatMap((kind) => issues.find((issue) => issue.kind === kind && issue.won)?.no ?? []));
  const spare = issues.length - KEPT;
  let dropped = 0;
  return issues.filter(({ no }) => firsts.has(no) || dropped >= spare || (dropped++, false));
};

export const withIssue = (press: PressState, issue: Omit<Issue, 'no'>): PressState => {
  const no = Math.min(Math.max(0, ...press.issues.map((entry) => entry.no)) + 1, MAX_NO);
  return { ...press, issues: trimmed([...press.issues, { no, ...issue }]) };
};

/** Die Ausgabe zum eben beendeten Turnier. `null`, solange es noch läuft. */
export const cupIssue = ({ career }: Pick<SaveV2, 'career'>, day: string, numbers: Pick<Issue, 'avg' | 'big'>): Omit<Issue, 'no'> | null => {
  const { cup } = career;
  if (!cup || cup.status === 'running') return null;
  const own = cup.results.filter(({ a }) => a === PLAYER);
  const last = own[own.length - 1];
  if (!last) return null;
  const won = cup.status === 'won';
  const champ = cup.results[cup.results.length - 1].winner;
  return {
    day, kind: cup.kind ?? 'stadt', won, foe: last.b, legs: [...last.legs], round: last.round, ...numbers,
    ...(!won && { champ }), path: own.map(({ b, legs }) => [b, ...legs])
  };
};

/** Gibt es überhaupt etwas aufzuhängen? */
export const hasPressWall = (save: Pick<SaveV2, 'press' | 'career' | 'stats'>): boolean => pressOf(save).issues.length > 0 || photosOf(save).length > 0;

/** Welche Seiten an der Wand hängen: die schönsten Siege, sonst das Neueste. Höchstens zwei. */
export const clippings = ({ issues }: PressState): Issue[] => {
  const worth = ({ kind, won }: Issue): number => (won ? { krone: 4, pfeil: 3, stadt: 2, liga: 1 }[kind] : 0);
  const best = [...issues].sort((a, b) => worth(b) - worth(a) || b.no - a.no);
  const second = best.find((issue) => issue.kind !== best[0].kind) ?? best[1];
  return best.length < 2 ? best : [best[0], second];
};

export const PHOTO_IDS = ['krone', 'pokal', 'max', 'liga', 'finish'] as const;
export type PhotoId = (typeof PHOTO_IDS)[number];
/** Ab diesem Finish kommt der Fotograf. */
const PHOTO_FINISH = 100;

/** Das Ende der Geschichte steht genau einmal in der Zeitung, auch bei einem Stand von früher. */
export const taleIssue = (save: Pick<SaveV2, 'press' | 'career'>, day: string): Omit<Issue, 'no'> | null =>
  isTaleTold(save.career) && !pressOf(save).issues.some(({ kind }) => kind === 'pfeil') ? { day, kind: 'pfeil', won: true } : null;

/** Sofortbilder an der Wand, das Größte zuerst. Höchstens drei. */
export const photosOf = ({ career, stats }: Pick<SaveV2, 'career' | 'stats'>): PhotoId[] => {
  const has: Record<PhotoId, boolean> = {
    krone: (career.crownsWon ?? 0) > 0, pokal: career.cupsWon > 0, max: stats.count180 > 0,
    liga: (career.season?.titles ?? []).some((n) => n > 0), finish: stats.highestCheckout >= PHOTO_FINISH
  };
  return PHOTO_IDS.filter((id) => has[id]).slice(0, 3);
};

// --- Spielstand ---------------------------------------------------------------

const int = (value: unknown, max: number): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 0), max) : undefined);
const id = (value: unknown): string | undefined => (typeof value === 'string' && /^[\w-]{1,24}$/.test(value) ? value : undefined);
const MOST_ROUNDS = CUP_ROUNDS.krone.length;

const parseIssue = (value: unknown): Issue[] => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const [no, kind] = [int(raw.no, MAX_NO), ISSUE_KINDS.find((entry) => entry === raw.kind)];
  if (!no || !kind || typeof raw.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.day)) return [];
  const legs = Array.isArray(raw.legs) ? raw.legs.map((n) => int(n, 99) ?? 0) : [];
  const [foe, champ, round, big] = [id(raw.foe), id(raw.champ), int(raw.round, MOST_ROUNDS - 1), int(raw.big, 180)];
  const avg = typeof raw.avg === 'number' && Number.isFinite(raw.avg) ? Math.min(Math.max(raw.avg, 0), 180) : undefined;
  const path = (Array.isArray(raw.path) ? raw.path : []).slice(0, MOST_ROUNDS).flatMap((step): [string, number, number][] => {
    const who = Array.isArray(step) ? id(step[0]) : undefined;
    return who ? [[who, int(step[1], 99) ?? 0, int(step[2], 99) ?? 0]] : [];
  });
  return [{
    no, day: raw.day, kind, won: raw.won === true, ...(foe && { foe }), ...(champ && { champ }), ...(legs.length === 2 && { legs: legs as [number, number] }),
    ...(round !== undefined && { round }), ...(avg !== undefined && { avg }), ...(big !== undefined && { big }), ...(path.length > 0 && { path })
  }];
};

export const parsePress = (value: unknown): PressState => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const issues = (Array.isArray(raw.issues) ? raw.issues : []).flatMap(parseIssue).sort((a, b) => a.no - b.no).filter(({ no }, i, all) => all[i - 1]?.no !== no);
  return { issues: trimmed(issues), read: int(raw.read, MAX_NO) ?? 0 };
};
