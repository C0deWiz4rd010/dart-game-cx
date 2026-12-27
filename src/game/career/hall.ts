import type { CareerState } from '../save/schema';
import { PLAYER, cupPairs, kindOf, nextPlayerMatch, roundsOf, type CupKind } from './cup';
import { cupOpponentOf, isOpponent, opponentOf, type Opponent } from './ladder';

/** Ohne laufendes Turnier trainieren diese auf der Bühne. */
const LOCALS: Readonly<Record<CupKind, readonly string[]>> = { stadt: ['rex', 'selma', 'bruno', 'mia'], krone: ['kron', 'violetta', 'buchhalter'] };
const MOST = 4;

/** Wer auf der Bühne eines Turniers steht: der nächste Gegner zuerst, dann wer noch im Turnier ist. Jede Figur kommt nur einmal vor. */
export const cupGuests = (career: CareerState, kind: CupKind): Opponent[] => {
  const cup = kindOf(career.cup) === kind ? career.cup : null;
  const next = cup && nextPlayerMatch(cup);
  const ids = cup && next ? [next.opponent, ...cupPairs(cup, cup.round).flat().filter((id) => id !== PLAYER && id !== next.opponent)] : LOCALS[kind];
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

/** Turnierplan je Runde, `null` ohne dieses Turnier. */
export const cupPlan = (career: CareerState, you: string, kind: CupKind = 'stadt'): PlanPair[][] | null => {
  const { cup } = career;
  if (!cup || kindOf(cup) !== kind) return null;
  const nameOf = (id: string | undefined): string | null => (id === PLAYER ? you : id !== undefined && isOpponent(id) ? opponentOf(career, id).name : null);
  return roundsOf(cup).map((_, round) => {
    const pairs = cupPairs(cup, round);
    return Array.from({ length: cup.slots.length >> (round + 1) }, (__, i): PlanPair => {
      const pair: (string | undefined)[] = pairs[i] ?? [undefined, undefined];
      const result = cup.results.find((entry) => entry.round === round && entry.a === pair[0] && entry.b === pair[1]);
      return { names: [nameOf(pair[0]), nameOf(pair[1])], winner: seatOf(pair, result?.winner), own: seatOf(pair, PLAYER) };
    });
  });
};
