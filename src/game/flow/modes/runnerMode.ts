import { SEGMENTS } from '../../rules/board';
import { createRng, hashInts } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, powerOf, stepsBetween, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const RUNNER_ROUNDS = 8;
/** So lange bleibt das Licht auf einer Zahl, von Runde zu Runde kürzer. */
const STEP_MS = [1300, 1200, 1100, 1000, 900, 800, 700, 600];
const HIT = 20;
const NEAR = 5;

export interface RunnerState extends Tally {
  seed: number;
  /** Platz der beleuchteten Zahl im Uhrzeigersinn ab der 20. */
  at: number;
  /** 1 im Uhrzeigersinn, -1 dagegen. */
  way: number;
  ms: number;
  stepMs: number;
}

export const runnerNumber = ({ at }: RunnerState): number => SEGMENTS[at];

/** Wo das Licht in dieser Runde beginnt, wohin und wie schnell es läuft. */
export const runnerStart = (seed: number, round: number): Pick<RunnerState, 'at' | 'way' | 'stepMs'> => ({
  at: Math.floor(createRng(hashInts(seed, round)).next() * SEGMENTS.length),
  way: round % 2 === 1 ? 1 : -1,
  stepMs: STEP_MS[Math.min(STEP_MS.length, round) - 1]
});

const gain = (state: RunnerState, segment: number | null, power: number): number => {
  const steps = stepsBetween(runnerNumber(state), segment);
  if (steps === 0) return HIT * power;
  return steps !== null && Math.abs(steps) === 1 ? NEAR * power : 0;
};

/** Das Licht wandert, auch während der Dart fliegt. Wer trifft, wo es beim Einschlag steht, bekommt Punkte. */
export const runnerMode: ModeEngine<RunnerState> = {
  id: 'runner',
  init: (_format, seats, seed) => ({ ...newTally(seats, RUNNER_ROUNDS), seed, at: 0, way: 1, ms: 0, stepMs: STEP_MS[0] }),
  beginVisit: (old, seat) => {
    const state = openTally(old, seat);
    const round = roundOf(state.rounds, seat);
    // In einer Runde beginnt das Licht für alle an derselben Stelle.
    return { ...state, ...runnerStart(state.seed, round), ms: 0 };
  },
  tick: (state, dtMs) => {
    const ms = state.ms + dtMs;
    const steps = Math.floor(ms / state.stepMs);
    const n = SEGMENTS.length;
    return { ...state, ms: ms - steps * state.stepMs, at: (((state.at + steps * state.way) % n) + n) % n };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    return tallyDart(state, seat, gain(state, field.segment, powerOf(field)));
  },
  lights: (state) => only(wedge(runnerNumber(state))),
  worth: (state, _seat, field) => gain(state, field.segment, powerOf(field)),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
