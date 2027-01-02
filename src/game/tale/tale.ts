import type { FigureId } from '../characters/figures';
import type { MatchFormat } from '../flow/modeEngine';
import { opponentAt, tierReached, type Opponent, type TierId } from '../career/ladder';
import type { CareerState } from '../save/schema';
import { CHAPTERS, chapterOf, type Chapter, type ChapterId, type MatchStep, type Step } from './chapters';

// Wie weit die Geschichte ist. Reine Rechnung auf dem Spielstand, Bilder und Texte kennt sie nicht.

export interface TaleState {
  /** Wo es weitergeht. Fehlt das Kapitel, ist die Geschichte bis hierher erzählt. */
  chapter: ChapterId | null;
  step: number;
  /** Entscheidungen, etwa `glocke`. */
  flags: string[];
  /** Wer in deiner Ecke steht. */
  corner?: FigureId;
  /** So oft ging das laufende Match schon verloren. */
  lost?: number;
  /** Aus eigener Tasche ins Spendenglas geworfen. */
  given?: number;
  /** Fertige Kapitel, der Reihe nach. */
  done: ChapterId[];
  /** Tag, an dem zuletzt eine Szene lief. Wer später wiederkommt, liest erst, was bisher geschah. */
  day?: string;
}

type Holder = Pick<CareerState, 'tale'>;
const FRESH: TaleState = { chapter: CHAPTERS[0].id, step: 0, flags: [], done: [] };

/** Kommt mit einer neuen Fassung ein Kapitel dazu, geht es für alle dort weiter, die mit dem Rest schon fertig sind. */
export const taleOf = ({ tale }: Holder): TaleState => {
  if (!tale) return FRESH;
  if (tale.chapter && chapterOf(tale.chapter)) return tale;
  const next = CHAPTERS.find(({ id }) => !tale.done.includes(id));
  return next ? { ...tale, chapter: next.id, step: 0 } : { ...tale, chapter: null, step: 0 };
};

export const flagsOf = (career: Holder): ReadonlySet<string> => new Set(taleOf(career).flags);

const stepAt = (chapter: Chapter, step: number, flags: ReadonlySet<string>): Step | undefined => {
  const turn = chapter.steps[step];
  return typeof turn === 'function' ? turn(flags) : turn;
};

export interface Now {
  chapter: Chapter;
  no: number;
  step: Step;
  /** Diese Stufe fehlt noch, `null` wenn es gleich weitergehen kann. */
  needs: TierId | null;
}

/** Was als Nächstes kommt, `null` nach dem letzten Kapitel. */
export const taleNow = (career: CareerState): Now | null => {
  const { chapter: id, step: at } = taleOf(career);
  const chapter = id && chapterOf(id);
  if (!chapter) return null;
  const step = stepAt(chapter, at, flagsOf(career)) ?? stepAt(chapter, chapter.steps.length - 1, flagsOf(career));
  return step ? { chapter, no: CHAPTERS.indexOf(chapter), step, needs: chapter.needs && !tierReached(career, chapter.needs) ? chapter.needs : null } : null;
};

/** Ist die ganze Geschichte erzählt? */
export const isTaleTold = (career: Holder): boolean => taleOf(career).done.includes('krone');

/** Was bis jetzt für den Pfeil zusammengekommen ist. */
export const jarOf = (career: Holder): number => {
  const { done, given = 0 } = taleOf(career);
  return done.reduce((sum, id) => sum + (chapterOf(id)?.jar ?? 0), 0) + given;
};

/** Einen Schritt weiter. Nach dem letzten ist das Kapitel fertig und das nächste offen. */
const advance = (career: CareerState): { career: CareerState; done: Chapter | null } => {
  const tale = taleOf(career);
  const chapter = tale.chapter && chapterOf(tale.chapter);
  if (!chapter) return { career, done: null };
  const { lost: _, ...rest } = tale;
  if (tale.step + 1 < chapter.steps.length) return { career: { ...career, tale: { ...rest, step: tale.step + 1 } }, done: null };
  const next = CHAPTERS[CHAPTERS.indexOf(chapter) + 1];
  return { career: { ...career, tale: { ...rest, chapter: next?.id ?? null, step: 0, done: [...tale.done, chapter.id] } }, done: chapter };
};

/** Was eine Szene hinterlässt. */
export interface SceneResult {
  flags: readonly string[];
  corner?: FigureId;
}

/** Nach einer Szene. `null`, wenn sie gerade gar nicht dran ist, etwa weil ein zweiter Tab weiter ist. */
export const withScene = (career: CareerState, id: string, { flags, corner }: SceneResult): { career: CareerState; done: Chapter | null } | null => {
  const now = taleNow(career);
  if (now?.step.kind !== 'scene' || now.step.id !== id || now.needs) return null;
  const tale = taleOf(career);
  return advance({ ...career, tale: { ...tale, flags: [...new Set([...tale.flags, ...flags])], ...(corner && { corner }) } });
};

/** Münzen ins Glas. `null`, wenn es zu wenige sind. */
export const withGift = (career: CareerState, coins: number): { career: CareerState; coins: number } | null => {
  const now = taleNow(career);
  if (now?.step.kind !== 'jar' || now.needs || coins < now.step.coins) return null;
  const tale = taleOf(career);
  return { career: advance({ ...career, tale: { ...tale, given: (tale.given ?? 0) + now.step.coins } }).career, coins: coins - now.step.coins };
};

/** Die Spur ist gefunden. `null`, wenn gerade keine liegt. */
export const withClue = (career: CareerState, id: string): CareerState | null => {
  const now = taleNow(career);
  return now?.step.kind === 'clue' && now.step.id === id && !now.needs ? advance(career).career : null;
};

/** Merkt sich den Tag. */
export const onDay = (career: CareerState, day: string): CareerState => (career.tale ? { ...career, tale: { ...career.tale, day } } : career);
/** War man an diesem Tag noch nicht dabei und ist schon mittendrin? */
export const isBackAfterBreak = (career: Holder, day: string): boolean => {
  const { done, step, day: last } = taleOf(career);
  return (done.length > 0 || step > 0) && last !== day;
};

// --- Matches -------------------------------------------------------------------

const PREFIX = 'tale:';
export const isTaleId = (matchId: string): boolean => matchId.startsWith(PREFIX);

export interface TaleMatch {
  id: string;
  kind: 'tale';
  opponent: Opponent;
  format: MatchFormat;
  step: MatchStep;
}

/** Nach jeder Niederlage kommt der Gegner dir ein Stück entgegen, damit die Geschichte nicht stecken bleibt. */
const MERCY = { perLoss: 5, most: 20 } as const;
/** So oft macht eine Niederlage den Gegner noch schwächer. */
export const MERCY_LOSSES = MERCY.most / MERCY.perLoss;

/** Das Match, das gerade dran ist. */
export const taleMatch = (career: CareerState): TaleMatch | null => {
  const now = taleNow(career);
  if (now?.step.kind !== 'match' || now.needs) return null;
  const { step } = now;
  const { lost = 0 } = taleOf(career);
  const base = opponentAt(step.rival, 0);
  const strength = Math.max(base.strength + (step.offset ?? 0) - Math.min(lost * MERCY.perLoss, MERCY.most), 10);
  return { id: `${PREFIX}${step.id}:${lost}`, kind: 'tale', step, opponent: { ...base, strength }, format: { mode: 'x01', ...step.rules } };
};

/** Nach einem Match der Geschichte. Verloren geht nichts, man versucht es noch einmal. */
export const withTaleMatch = (career: CareerState, won: boolean): { career: CareerState; done: Chapter | null } => {
  const tale = taleOf(career);
  const step = taleNow(career)?.step;
  if (step?.kind === 'match' && step.outcome === 'both') return advance({ ...career, tale: { ...tale, flags: [...new Set([...tale.flags, `${step.id}${won ? 'Sieg' : 'Patt'}`])] } });
  if (won) return advance(career);
  return { career: { ...career, tale: { ...tale, lost: (tale.lost ?? 0) + 1 } }, done: null };
};

// --- Lesen ---------------------------------------------------------------------

const MOST_FLAGS = 80;
export const parseTale = (value: unknown, count: (value: unknown) => number, isFigure: (id: string) => boolean): TaleState | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const words = (list: unknown): string[] => (Array.isArray(list) ? [...new Set(list.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 24))].slice(0, MOST_FLAGS) : []);
  const chapter = typeof raw.chapter === 'string' ? chapterOf(raw.chapter) : undefined;
  const [lost, given] = [count(raw.lost), count(raw.given)];
  return {
    chapter: chapter?.id ?? null,
    step: chapter ? Math.min(count(raw.step), chapter.steps.length - 1) : 0,
    flags: words(raw.flags),
    done: words(raw.done).filter((id): id is ChapterId => chapterOf(id) !== undefined),
    ...(typeof raw.corner === 'string' && isFigure(raw.corner) && { corner: raw.corner as FigureId }),
    ...(lost > 0 && { lost }),
    ...(given > 0 && { given }),
    ...(typeof raw.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(raw.day) && { day: raw.day })
  };
};
