import { SEGMENTS, type Field } from '../../../rules/board';
import { createRng, hashInts } from '../../../rules/rng';
import type { ModeEngine } from '../../modeEngine';
import { fieldOf, powerOf } from '../lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from '../rounds';

export const SPIN_ROUNDS = 8;
/** Ab dieser Runde dreht sich der Ring nach jedem Dart. */
export const DIZZY_ROUND = 5;

export interface SpinState extends Tally {
  seed: number;
  /** Um so viele Felder hat sich der Zahlenring gegen den Uhrzeigersinn gedreht. */
  turn: number;
  /** So hießen die Felder der laufenden Aufnahme, als sie getroffen wurden. */
  names: string[];
}

/** Welche Zahl gerade über einem Feld steht. Das Bull dreht sich nicht mit. */
export const spinNumber = ({ turn }: Pick<SpinState, 'turn'>, segment: number | null): number | null => {
  const at = SEGMENTS.indexOf(segment ?? 0);
  return at < 0 ? segment : SEGMENTS[(at + turn) % SEGMENTS.length];
};

const valueOf = (state: Pick<SpinState, 'turn'>, field: Field): number => (field.segment === 25 ? field.score : (spinNumber(state, field.segment) ?? 0) * powerOf(field));

const RINGS: Partial<Record<Field['ring'], string>> = { triple: 'T', double: 'D' };
const nameOf = (state: Pick<SpinState, 'turn'>, field: Field): string =>
  field.segment === null ? 'MISS' : field.segment === 25 ? field.id : `${RINGS[field.ring] ?? 'S'}${spinNumber(state, field.segment)}`;

/** Mindestens drei Felder weiter, sonst merkt es niemand. */
const turnAt = (seed: number, round: number, dart: number): number => {
  let at = 0;
  for (let r = 1; r <= round; r += 1) {
    const last = r >= DIZZY_ROUND ? (r === round ? dart : 2) : 0;
    for (let d = 0; d <= last; d += 1) at += 3 + Math.floor(createRng(hashInts(seed, r, d, 9)).next() * 15);
  }
  return at % SEGMENTS.length;
};

/** Der Zahlenring dreht sich vor jeder Aufnahme, später nach jedem Dart. Es zählt die Zahl, die gerade darüber steht. */
export const spinMode: ModeEngine<SpinState> = {
  id: 'spin',
  init: (_format, seats, seed) => ({ ...newTally(seats, SPIN_ROUNDS), seed, turn: 0, names: [] }),
  beginVisit: (old, seat) => {
    const state = openTally(old, seat);
    return { ...state, turn: turnAt(state.seed, roundOf(state.rounds, seat), 0), names: [] };
  },
  applyDart: (state, seat, dart) => {
    const field = fieldOf(dart);
    const round = roundOf(state.rounds, seat);
    const names = [...state.names, nameOf(state, field)];
    const turn = round >= DIZZY_ROUND && names.length < 3 ? turnAt(state.seed, round, names.length) : state.turn;
    return tallyDart({ ...state, names, turn }, seat, valueOf(state, field));
  },
  lights: () => ({ targets: [], painted: new Map() }),
  worth: (state, _seat, field) => valueOf(state, field),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
