import { DARTS_PER_VISIT } from '../../rules/x01';
import type { ApplyResult } from '../modeEngine';

/** Zählt Aufnahmen in Modi mit fester Rundenzahl. */
export interface Rounds {
  total: number;
  /** Begonnene Aufnahmen je Platz. */
  visits: number[];
  /** Darts, die in der laufenden Aufnahme noch bleiben. */
  left: number;
}

export const newRounds = (seats: number, total: number): Rounds => ({ total, visits: Array.from({ length: seats }, () => 0), left: DARTS_PER_VISIT });

export const openRound = (rounds: Rounds, seat: number): Rounds => ({
  ...rounds,
  visits: rounds.visits.map((count, i) => (i === seat ? count + 1 : count)),
  left: DARTS_PER_VISIT
});

/** Vor der allerersten Aufnahme. Hier bekommt einen kleinen Vorsprung, wer durch die Reihenfolge im Nachteil ist. */
export const isOpening = ({ visits }: Rounds): boolean => visits.length > 1 && visits.every((count) => count === 0);

/** Punkte vorab, je nachdem, wer wievielter ist: `of(0)` beginnt. Gilt nur vor der ersten Aufnahme. */
export const headStart = <S extends Tally>(state: S, seat: number, of: (order: number, seats: number) => number): S => {
  const n = state.points.length;
  return isOpening(state.rounds) ? { ...state, points: state.points.map((_, i) => of((i - seat + n) % n, n)) } : state;
};

/** `done`, sobald alle Plätze alle Aufnahmen geworfen haben. */
export const useDart = (rounds: Rounds): { rounds: Rounds; done: boolean } => {
  const next = { ...rounds, left: rounds.left - 1 };
  return { rounds: next, done: next.left === 0 && next.visits.every((count) => count >= next.total) };
};

/** Stand eines Modus mit fester Rundenzahl und Punkten je Platz. */
export interface Tally {
  rounds: Rounds;
  points: number[];
}

export const newTally = (seats: number, total: number): Tally => ({ rounds: newRounds(seats, total), points: Array.from({ length: seats }, () => 0) });

export const openTally = <S extends Tally>(state: S, seat: number): S => ({ ...state, rounds: openRound(state.rounds, seat) });

/** Bucht einen Dart und beendet die Partie nach der letzten Aufnahme. `visitOver` lässt die restlichen Darts verfallen. */
export const tallyDart = <S extends Tally>(state: S, seat: number, gain: number, { visitOver = false, hit = gain > 0 } = {}): ApplyResult<S> => {
  const { rounds, done } = useDart(visitOver ? { ...state.rounds, left: 1 } : state.rounds);
  const points = state.points.map((sum, i) => (i === seat ? sum + gain : sum));
  return {
    state: { ...state, rounds, points },
    verdict: { kind: hit ? 'hit' : 'miss' },
    visitOver,
    points: Math.max(0, gain),
    ...(done ? decide(points) : { unitWonBy: null, sessionOver: false })
  };
};

/** Laufende Runde ab 1. */
export const roundOf = ({ visits }: Rounds, seat: number): number => Math.max(1, visits[seat]);

/** Höchste Zahl gewinnt. Bei Gleichstand entscheidet das Stechen, allein gibt es nur ein Ergebnis. */
export const decide = (scores: readonly number[]): Pick<ApplyResult<unknown>, 'unitWonBy' | 'sessionOver' | 'tied'> => {
  if (scores.length === 1) return { unitWonBy: null, sessionOver: true };
  const best = Math.max(...scores);
  const first = scores.flatMap((score, seat) => (score === best ? [seat] : []));
  return first.length === 1 ? { unitWonBy: first[0], sessionOver: true } : { unitWonBy: null, sessionOver: true, tied: first };
};
