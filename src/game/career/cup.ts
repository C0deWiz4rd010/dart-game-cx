import { x01Format } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import { createRng, hashInts, type Rng } from '../rules/rng';
import type { CupState } from '../save/schema';
import { CUP_GUESTS, isOpponent } from './ladder';

export const PLAYER = 'player';
export type CupKind = 'stadt' | 'krone';
const CITY: readonly MatchFormat[] = [x01Format(301, 'double', 2), x01Format(301, 'double', 2), x01Format(501, 'double', 2)];
const BIG = x01Format(501, 'double', 2);
/** Runden je Turnier, die letzte ist das Finale. */
export const CUP_ROUNDS: Readonly<Record<CupKind, readonly MatchFormat[]>> = { stadt: CITY, krone: [BIG, BIG, BIG, x01Format(501, 'double', 3)] };
export const kindOf = (cup: CupState | null): CupKind => cup?.kind ?? 'stadt';
export const roundsOf = (cup: CupState | null): readonly MatchFormat[] => CUP_ROUNDS[kindOf(cup)];
/** So viele Runden kommen nach der laufenden noch, 0 im Finale. */
export const roundsLeft = (cup: CupState): number => roundsOf(cup).length - 1 - cup.round;

/** Leg-Gewinn je Punkt Unterschied im Schnitt. Gemessen an Legs der echten KI (Heinz bis Rex, 301 und 501, Doppel-Out). */
const EDGE_PER_POINT = 0.09;

/** Eigene Legs, Legs des Gegners. */
export type Legs = readonly [number, number];

export const shuffled = <T>(items: readonly T[], rng: Rng): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Der Spieler steht oben, Rex ganz unten. So treffen sie frühestens im Finale aufeinander. */
export const createCup = (seed: number): CupState => {
  const rng = createRng(hashInts(seed));
  const [a, b, c, d] = shuffled(CUP_GUESTS, rng);
  const [near, far] = shuffled(['bruno', 'selma'], rng);
  return { seed, round: 0, slots: [PLAYER, a, near, b, c, far, d, 'rex'], results: [], status: 'running' };
};

/**
 * Kronenmeisterschaft: Der Spieler steht oben, Viktor Kron ganz unten. In jedem Viertel wartet jemand Starkes, der Weg dorthin wird von Runde zu
 * Runde schwerer. Heinz, Mia und Kalle sitzen im Publikum.
 */
export const createCrown = (seed: number): CupState => {
  const rng = createRng(hashInts(seed, 16));
  const easy = shuffled(['paul', 'willi', 'jule', 'uwe'], rng);
  const [a, b, c, d, e, f] = shuffled(['pia', 'bruno', 'joerg', 'enno', 'gerda', 'ronny'], rng);
  const [near, far] = shuffled(['violetta', 'selma'], rng);
  return {
    kind: 'krone', seed, round: 0, results: [], status: 'running',
    slots: [PLAYER, easy[0], a, b, easy[1], near, c, 'buchhalter', 'rex', easy[2], d, far, e, easy[3], f, 'kron']
  };
};

/** Paarungen einer Runde. Leer, solange die Runde davor nicht gespielt ist. */
export const cupPairs = (cup: CupState, round: number): [string, string][] => {
  const entrants = round === 0 ? cup.slots : cup.results.filter((result) => result.round === round - 1).map((result) => result.winner);
  return Array.from({ length: Math.floor(entrants.length / 2) }, (_, i): [string, string] => [entrants[2 * i], entrants[2 * i + 1]]);
};

/** `null`, wenn das Turnier vorbei ist oder der Spielstand beschädigt wurde. */
export const nextPlayerMatch = (cup: CupState): { opponent: string; round: number; format: MatchFormat } | null => {
  if (cup.status !== 'running') return null;
  const [own, ...others] = cupPairs(cup, cup.round).flat();
  if (own !== PLAYER || others.length !== (cup.slots.length >> cup.round) - 1 || !others.every(isOpponent)) return null;
  return { opponent: others[0], round: cup.round, format: roundsOf(cup)[cup.round] };
};

/** Würfelt ganze Legs statt einzelner Darts, das kostet nichts und trifft die Stärken gut genug. */
export const simulateLegs = (a: number, b: number, legsToWin: number, rng: Rng): [number, number] => {
  const chance = 1 / (1 + Math.exp(-EDGE_PER_POINT * (a - b)));
  const legs: [number, number] = [0, 0];
  while (Math.max(...legs) < legsToWin) legs[rng.next() < chance ? 0 : 1] += 1;
  return legs;
};

/** Trägt das Match des Spielers ein und spielt den Rest der Runde aus. Scheidet er aus, läuft das Turnier ohne ihn zu Ende. */
export const resolveRound = (cup: CupState, own: Legs, strengthOf: (id: string) => number): CupState => {
  const { round, seed } = cup;
  const status = own[0] > own[1] ? cup.status : 'lost';
  const results = cupPairs(cup, round).map(([a, b], i) => {
    const legs: [number, number] = a === PLAYER
      ? [...own]
      : simulateLegs(strengthOf(a), strengthOf(b), roundsOf(cup)[round].legsToWin, createRng(hashInts(seed, round, i)));
    return { round, a, b, winner: legs[0] > legs[1] ? a : b, legs };
  });
  const played: CupState = { ...cup, results: [...cup.results, ...results], status };
  if (round === roundsOf(cup).length - 1) return status === 'running' ? { ...played, status: 'won' } : played;
  const next = { ...played, round: round + 1 };
  return status === 'lost' ? resolveRound(next, own, strengthOf) : next;
};
