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

/** `done`, sobald alle Plätze alle Aufnahmen geworfen haben. */
export const useDart = (rounds: Rounds): { rounds: Rounds; done: boolean } => {
  const next = { ...rounds, left: rounds.left - 1 };
  return { rounds: next, done: next.left === 0 && next.visits.every((count) => count >= next.total) };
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
