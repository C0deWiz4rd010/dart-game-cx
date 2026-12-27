import { SEGMENTS } from '../../rules/board';
import { createRng } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, paint, powerOf, wedge } from './lights';
import { decide, isOpening, newRounds, openRound, type Rounds } from './rounds';

export const KILLER_LIVES = 5;
/** So viele Marken auf der eigenen Zahl machen scharf. */
export const KILLER_MARKS = 3;
/** Wer nicht beginnt, hat schon Marken. Gemessen mit `tools/balance/firstSeat.mjs`. */
const HEAD_START = 1;
/** Danach gewinnt, wer die meisten Leben hat. */
export const KILLER_ROUNDS = 15;

export interface KillerState {
  rounds: Rounds;
  /** Eigene Zahl je Platz. */
  own: number[];
  marks: number[];
  lives: number[];
}

const isAlive = ({ lives }: KillerState, seat: number): boolean => lives[seat] > 0;

/** Verteilt die Zahlen gleichmäßig um die Scheibe, damit niemand neben dem anderen liegt. */
const numbers = (seats: number, seed: number): number[] => {
  const first = Math.floor(createRng(seed).next() * SEGMENTS.length);
  return Array.from({ length: seats }, (_, i) => SEGMENTS[(first + Math.round((i * SEGMENTS.length) / seats)) % SEGMENTS.length]);
};

/** Erst die eigene Zahl dreimal treffen, danach kosten Treffer auf fremde Zahlen deren Besitzer Leben. */
export const killerMode: ModeEngine<KillerState> = {
  id: 'killer',
  init: (_format, seats, seed) => ({
    rounds: newRounds(seats, KILLER_ROUNDS), own: numbers(seats, seed), marks: Array.from({ length: seats }, () => 0), lives: Array.from({ length: seats }, () => KILLER_LIVES)
  }),
  beginVisit: (state, seat) => ({
    ...state,
    rounds: openRound(state.rounds, seat),
    marks: isOpening(state.rounds) ? state.marks.map((n, i) => (i === seat ? n : HEAD_START)) : state.marks
  }),
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const armed = state.marks[seat] >= KILLER_MARKS;
    const who = field.segment === null ? -1 : state.own.indexOf(field.segment);
    const power = powerOf(field);
    const rounds = { ...state.rounds, left: state.rounds.left - 1 };
    const marks = who === seat && !armed ? state.marks.map((n, i) => (i === seat ? Math.min(KILLER_MARKS, n + power) : n)) : state.marks;
    const isShot = armed && who >= 0 && who !== seat && isAlive(state, who);
    const lives = isShot ? state.lives.map((n, i) => (i === who ? Math.max(0, n - power) : n)) : state.lives;
    const next: KillerState = { ...state, rounds, marks, lives };
    const alive = lives.flatMap((n, i) => (n > 0 ? [i] : []));
    const verdict = { kind: isShot || marks !== state.marks ? ('hit' as const) : ('miss' as const) };
    if (alive.length === 1 && lives.length > 1) return { state: next, verdict, visitOver: true, unitWonBy: alive[0], sessionOver: true };
    const done = rounds.left === 0 && alive.every((i) => rounds.visits[i] >= rounds.total);
    return { state: next, verdict, visitOver: false, ...(done ? decide(lives) : { unitWonBy: null, sessionOver: false }) };
  },
  lights: (state, seat) => {
    const armed = state.marks[seat] >= KILLER_MARKS;
    const alive = state.own.flatMap((n, i) => (isAlive(state, i) ? [[n, i] as const] : []));
    return {
      targets: armed ? [] : wedge(state.own[seat]),
      painted: paint(alive.map(([n, i]) => [wedge(n), i]))
    };
  },
  worth: (state, seat, field) => {
    const who = field.segment === null ? -1 : state.own.indexOf(field.segment);
    const power = powerOf(field);
    if (state.marks[seat] < KILLER_MARKS) return who === seat ? Math.min(power, KILLER_MARKS - state.marks[seat]) : 0;
    if (who < 0 || who === seat || !isAlive(state, who)) return 0;
    // Wer selbst schon scharf ist, muss zuerst weg. Ein letztes Leben lohnt sich immer.
    return Math.min(power, state.lives[who]) * (state.marks[who] >= KILLER_MARKS ? 1.4 : 1) + (power >= state.lives[who] ? 2 : 0);
  },
  isOut: (state, seat) => !isAlive(state, seat),
  leader: ({ lives }) => lives.indexOf(Math.max(...lives))
};
