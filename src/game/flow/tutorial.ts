import { aimPoint, fieldById, type FieldId, type PointMm } from '../rules/board';

/** Fünf Lektionen mit echten Würfen. Nach ein paar Fehlversuchen geht es trotzdem weiter. */
export const LESSONS = ['aim', 'throw', 'timing', 'field', 'finish'] as const;
export type Lesson = (typeof LESSONS)[number];

export interface TutorialState {
  index: number;
  /** Würfe in dieser Lektion. */
  tries: number;
  /** So lange ruht das Fadenkreuz schon auf dem Ziel. */
  onTargetMs: number;
  /** Ob das letzte Doppel saß. */
  finished: boolean;
}

export type TutorialEvent = { t: 'aim'; aim: PointMm; dtMs: number } | { t: 'throw'; aim: PointMm; fieldId: FieldId; offMs: number };

const AIM_MM = 34;
const AIM_MS = 350;
/** So genau muss der Ring getroffen sein. */
const TIMING_MS = 110;
const MAX_TRIES: Record<Lesson, number> = { aim: 3, throw: 1, timing: 5, field: 6, finish: 3 };

export const startTutorial = (): TutorialState => ({ index: 0, tries: 0, onTargetMs: 0, finished: false });

/** `null`, sobald alle Lektionen geschafft sind. */
export const lessonOf = ({ index }: TutorialState): Lesson | null => LESSONS[index] ?? null;

/** Feld, das auf der Scheibe leuchtet. Bei der 20 zählt jeder Ring. */
export const lessonTarget = (state: TutorialState): { id: FieldId; whole: boolean } | null => {
  const lesson = lessonOf(state);
  if (lesson === 'aim' || lesson === 'field') return { id: 'S20', whole: true };
  return lesson === 'finish' ? { id: 'D16', whole: false } : null;
};

const onTarget = (aim: PointMm): boolean => {
  const at = aimPoint('S20');
  return Math.hypot(aim.x - at.x, aim.y - at.y) <= AIM_MM;
};

const next = (state: TutorialState, finished = false): TutorialState => ({ index: state.index + 1, tries: 0, onTargetMs: 0, finished });

export const advance = (state: TutorialState, event: TutorialEvent): TutorialState => {
  const lesson = lessonOf(state);
  if (!lesson) return state;
  if (event.t === 'aim') {
    if (lesson !== 'aim') return state;
    const onTargetMs = onTarget(event.aim) ? state.onTargetMs + event.dtMs : 0;
    if (onTargetMs >= AIM_MS) return next(state);
    return onTargetMs === state.onTargetMs ? state : { ...state, onTargetMs };
  }
  const { ring, segment } = fieldById(event.fieldId);
  const passed = {
    aim: onTarget(event.aim),
    throw: true,
    timing: Math.abs(event.offMs) <= TIMING_MS,
    field: segment === 20,
    finish: ring === 'double' && segment === 16
  }[lesson];
  const tries = state.tries + 1;
  return passed || tries >= MAX_TRIES[lesson] ? next(state, lesson === 'finish' && passed) : { ...state, tries };
};
