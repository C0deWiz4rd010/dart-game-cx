import { SEGMENTS } from '../../rules/board';
import { createRng, hashInts } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, powerOf, stepsBetween, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const MEMORY_ROUNDS = 6;
/** Länge der ersten Folge, jede Runde kommt ein Feld dazu. */
const FIRST_LENGTH = 3;
const ASKED = 3;
const SHOW_MS = 1000;
/** Kurz dunkel zwischen zwei Lampen. */
const GAP_MS = 220;
const HIT = 20;
const NEAR = 5;

export interface MemoryState extends Tally {
  seed: number;
  /** Zahlen der Folge in ihrer Reihenfolge. */
  order: number[];
  /** Gefragte Stellen ab 0, je Dart eine. */
  asked: number[];
  /** Was jemand mit schlechtem Gedächtnis dort vermutet. Nur die KI richtet sich danach. */
  guess: number[];
  /** Welche Lampe gerade gezeigt wird, -1 danach. */
  shown: number;
  dark: boolean;
  ms: number;
  /** So lange steht jede Lampe. Fehlt in älteren Ständen. */
  showMs?: number;
}

const shuffled = (list: readonly number[], next: () => number): number[] => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const k = Math.floor(next() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  return all;
};

const dartNo = ({ rounds }: MemoryState): number => ASKED - rounds.left;

/** Stelle der Folge, die jetzt gefragt ist, ab 1. */
export const memoryPlace = (state: MemoryState): number => state.asked[Math.min(ASKED - 1, dartNo(state))] + 1;

const gain = (from: number, segment: number | null, power: number): number => {
  const steps = stepsBetween(from, segment);
  if (steps === 0) return HIT * power;
  return steps !== null && Math.abs(steps) === 1 ? NEAR * power : 0;
};

/** Die Scheibe zeigt eine Folge von Zahlen, danach fragt sie nach drei davon. Jede Runde wird die Folge länger. */
export const memoryMode: ModeEngine<MemoryState> = {
  id: 'memory',
  init: ({ perks }, seats, seed) => ({ ...newTally(seats, MEMORY_ROUNDS), seed, order: [], asked: [0, 0, 0], guess: [], shown: -1, dark: false, ms: 0, ...(perks?.glow && { showMs: SHOW_MS + 300 }) }),
  beginVisit: (old, seat) => {
    const state = openTally(old, seat);
    const round = roundOf(state.rounds, seat);
    // Jeder Platz bekommt seine eigene Folge, sonst könnte der Nächste einfach zusehen.
    const { next } = createRng(hashInts(state.seed, round, seat));
    const order = shuffled(SEGMENTS, next).slice(0, FIRST_LENGTH - 1 + round);
    const asked = shuffled(order.map((_, i) => i), next).slice(0, ASKED).sort((a, b) => a - b);
    const guess = asked.map((i) => (next() < 0.05 * order.length ? order[Math.floor(next() * order.length)] : order[i]));
    return { ...state, order, asked, guess, shown: 0, dark: false, ms: 0 };
  },
  tick: (state, dtMs) => {
    if (state.shown < 0) return state;
    const ms = state.ms + dtMs;
    const each = state.showMs ?? SHOW_MS;
    const shown = Math.floor(ms / each);
    return { ...state, ms, shown: shown < state.order.length ? shown : -1, dark: ms % each > each - GAP_MS };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const wanted = state.order[state.asked[dartNo(state)]];
    // Wer schon wirft, hat genug gesehen.
    return tallyDart({ ...state, shown: -1 }, seat, gain(wanted, field.segment, powerOf(field)));
  },
  lights: ({ shown, dark, order }) => only(shown >= 0 && !dark ? wedge(order[shown]) : []),
  worth: (state, _seat, field) => gain(state.guess[dartNo(state)], field.segment, powerOf(field)),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
