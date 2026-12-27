import type { CareerState } from '../save/schema';
import { CUP_ROUNDS, PLAYER, cupPairs, nextPlayerMatch } from './cup';
import { cupOpponentOf, isOpponent, opponentOf, type Opponent } from './ladder';

/** Ohne laufendes Turnier trainieren diese in der Halle. */
const LOCALS: readonly string[] = ['rex', 'selma', 'bruno', 'mia'];
const MOST = 4;

/** Wer in der Halle auf der Bühne steht: der nächste Gegner zuerst, dann wer noch im Turnier ist. Jede Figur kommt nur einmal vor. */
export const hallGuests = (career: CareerState): Opponent[] => {
  const { cup } = career;
  const next = cup && nextPlayerMatch(cup);
  const ids = cup && next ? [next.opponent, ...cupPairs(cup, cup.round).flat().filter((id) => id !== PLAYER && id !== next.opponent)] : LOCALS;
  const out: Opponent[] = [];
  for (const id of ids) {
    const opponent = (next ? cupOpponentOf : opponentOf)(career, id);
    if (out.length < MOST && !out.some(({ baseId }) => baseId === opponent.baseId)) out.push(opponent);
  }
  return out;
};

/** Eine Paarung auf der Tafel. `null` steht für einen Platz, der noch offen ist. */
export interface PlanPair {
  names: readonly [string | null, string | null];
  /** Platz des Siegers und Platz des Spielers. */
  winner: 0 | 1 | null;
  own: 0 | 1 | null;
}

const seatOf = (pair: readonly (string | undefined)[], id: string | undefined): 0 | 1 | null => (id === undefined ? null : pair[0] === id ? 0 : pair[1] === id ? 1 : null);

/** Turnierplan je Runde, `null` ohne Turnier. */
export const cupPlan = (career: CareerState, you: string): PlanPair[][] | null => {
  const { cup } = career;
  if (!cup) return null;
  const nameOf = (id: string | undefined): string | null => (id === PLAYER ? you : id !== undefined && isOpponent(id) ? opponentOf(career, id).name : null);
  return CUP_ROUNDS.map((_, round) => {
    const pairs = cupPairs(cup, round);
    return Array.from({ length: 4 >> round }, (__, i): PlanPair => {
      const pair: (string | undefined)[] = pairs[i] ?? [undefined, undefined];
      const result = cup.results.find((entry) => entry.round === round && entry.a === pair[0] && entry.b === pair[1]);
      return { names: [nameOf(pair[0]), nameOf(pair[1])], winner: seatOf(pair, result?.winner), own: seatOf(pair, PLAYER) };
    });
  });
};
