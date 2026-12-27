import type { FlowEffect, Seat } from '../flow/matchFlow';
import { fieldById } from '../rules/board';
import { createRng, hashInts } from '../rules/rng';
import { isInField } from '../rules/x01';
import type { SaveV2 } from '../save/schema';
import { daysBetween } from '../systems/day';

export type DailyState = NonNullable<SaveV2['daily']>;

export interface DailyGoal {
  id: string;
  target: number;
  /** Fortschritt durch diesen Effekt. `duel` heißt, es gibt einen Gegner. */
  count(effect: FlowEffect, own: Seat, duel: boolean): number;
}

const onDart = (test: (dart: Extract<FlowEffect, { t: 'dartScored' }>) => boolean): DailyGoal['count'] => (effect, own) =>
  effect.t === 'dartScored' && effect.seat === own && test(effect) ? 1 : 0;
const onRing = (...rings: string[]) => onDart(({ dart }) => isInField(dart) && rings.includes(fieldById(dart.fieldId).ring));
const onVisit = (min: number): DailyGoal['count'] => (effect, own) =>
  effect.t === 'visitClosed' && effect.seat === own && effect.score >= min ? 1 : 0;

export const DAILY_GOALS: readonly DailyGoal[] = [
  { id: 'triples', target: 8, count: onRing('triple') },
  { id: 'doppel', target: 6, count: onRing('double') },
  { id: 'bull', target: 4, count: onRing('bull', 'outerBull') },
  { id: 'zwanziger', target: 20, count: onDart(({ dart }) => isInField(dart) && fieldById(dart.fieldId).segment === 20) },
  { id: 'sechziger', target: 5, count: onVisit(60) },
  { id: 'hunderter', target: 1, count: onVisit(100) },
  { id: 'finish', target: 2, count: onDart(({ verdict }) => verdict.kind === 'checkout') },
  { id: 'sieg', target: 1, count: (effect, own, duel) => (duel && effect.t === 'matchWon' && effect.seat === own ? 1 : 0) }
];

export const goalById = (id: string): DailyGoal | undefined => DAILY_GOALS.find((goal) => goal.id === id);

/** `day` als `JJJJ-MM-TT` in Ortszeit. Derselbe Tag ergibt immer dasselbe Ziel. */
export const goalForDay = (day: string): DailyGoal => {
  const roll = createRng(hashInts(...[...day].map((char) => char.charCodeAt(0)))).next();
  return DAILY_GOALS[Math.floor(roll * DAILY_GOALS.length)];
};

/** So weit darf der gespeicherte Tag voraus sein, etwa nach einem Flug nach Westen. Mehr war eine falsch gestellte Uhr. */
const AHEAD_DAYS = 2;

/** Ein anderes Ziel für heute, einmal am Tag. Der Fortschritt beginnt dabei neu. */
export const canSwapGoal = (daily: SaveV2['daily'], day: string): boolean => daily !== null && daily.day === day && !daily.done && !daily.swapped;
export const swapGoal = (daily: DailyState): DailyState => {
  const at = DAILY_GOALS.findIndex(({ id }) => id === daily.goalId);
  return { ...daily, goalId: DAILY_GOALS[(at + 3) % DAILY_GOALS.length].id, progress: 0, swapped: true };
};

/** Vor einem Match aufrufen, nie mittendrin. Eine zurückgestellte Uhr setzt den Fortschritt nicht zurück. */
export const dailyFor = (daily: SaveV2['daily'], day: string): DailyState =>
  daily && daily.day >= day && daysBetween(daily.day, day) <= AHEAD_DAYS && goalById(daily.goalId) ? daily : { day, goalId: goalForDay(day).id, progress: 0, done: false };

export const addProgress = (daily: DailyState, steps: number): DailyState => {
  const target = goalById(daily.goalId)?.target ?? Infinity;
  const progress = Math.min(daily.progress + steps, target);
  return { ...daily, progress, done: daily.done || progress >= target };
};
