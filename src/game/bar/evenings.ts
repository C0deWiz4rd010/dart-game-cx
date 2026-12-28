import type { FigureId } from '../characters/figures';
import { hashInts } from '../rules/rng';
import type { BarPlace } from './places';

// Besondere Abende in der Kneipe. Reine Rechnung aus Kalender und Karriere, die Requisiten baut `three/EveningProps.ts`.

export type EveningId = 'strom' | 'geburtstag' | 'quiz' | 'fernsehen';

export interface Evening {
  id: EveningId;
  /** Wer Geburtstag hat und den Hut trägt. */
  child: FigureId | null;
  /** Der Strom ist noch weg. */
  isDark: boolean;
  /** Wer im Fernsehen gegeneinander spielt. */
  match: readonly [string, string];
}

export const EVENINGS: readonly EveningId[] = ['strom', 'geburtstag', 'quiz', 'fernsehen'];
/** Jeder dritte Tag ist besonders. Öfter wäre es keiner mehr. */
const EVERY = 3;

const dayNumber = (now: Date): number => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/** Was heute los ist, `null` an einem gewöhnlichen Abend. Läuft das eigene Palastturnier, läuft es auch im Fernsehen. */
export const eveningAt = (now: Date, { games, crown }: { games: number; crown: boolean }): EveningId | null => {
  // Beim ersten Besuch soll man die Kneipe erst einmal so kennenlernen, wie sie ist.
  if (games < 1) return null;
  if (crown) return 'fernsehen';
  const day = dayNumber(now);
  return day % EVERY === 0 ? EVENINGS[(day / EVERY) % EVENINGS.length] : null;
};

/** Wer von denen, die da sind, heute Geburtstag hat. Den ganzen Tag dieselbe Person, solange sie da ist. */
export const birthdayOf = (now: Date, present: readonly FigureId[]): FigureId | null =>
  present.length > 0 ? present[(hashInts(dayNumber(now), 41) >>> 0) % present.length] : null;

/** Was es nur an diesem Abend gibt, Lage gemessen am gebauten Raum. */
export const EVENING_PLACES: Record<EveningId, BarPlace> = {
  strom: { id: 'sicherung', at: { x: 2.88, y: 1.5, z: 0.04 }, r: 0.24, sign: 1.86, stand: { x: 2.82, z: 1.2 }, low: true },
  geburtstag: { id: 'torte', at: { x: -1.72, y: 1.24, z: 4.98 }, r: 0.22, sign: 1.6, stand: { x: -1.32, z: 4.02 }, low: true },
  quiz: { id: 'quiztafel', at: { x: 0.98, y: 1.42, z: 5.02 }, r: 0.3, sign: 1.86, stand: { x: 1.27, z: 3.95 }, low: true },
  fernsehen: { id: 'fernseher', at: { x: 3.7, y: 2.46, z: 0.5 }, r: 0.36, sign: 2.9, stand: { x: 1.75, z: 2.25 } }
};

/** Kerzen in Flaschen: auf Tresen und Tischen. */
export const CANDLES: readonly { x: number; y: number; z: number }[] = [
  { x: -2.35, y: 1.121, z: 4.95 }, { x: 0.62, y: 1.121, z: 5.12 }, { x: 2.72, y: 1.121, z: 5.05 }, { x: 2.92, y: 1.091, z: 3.7 }, { x: -3.3, y: 0.736, z: 0.88 }
];

export interface QuizTurn {
  /** Welche Frage heute dran ist. */
  no: number;
  /** Reihenfolge der drei Antworten, 0 ist die richtige. */
  order: readonly number[];
}

/** Eine Frage am Tag. Die Antworten stehen jedes Mal anders. */
export const quizAt = (now: Date, questions: number): QuizTurn => {
  const day = dayNumber(now);
  const dice = hashInts(day, 97) >>> 0;
  const order = [0, 1, 2].map((i) => (i * (dice % 2 === 0 ? 1 : 2) + (dice >>> 4)) % 3);
  return { no: Math.floor(day / EVERY / EVENINGS.length) % questions, order };
};
export const QUIZ_COINS = 15;
