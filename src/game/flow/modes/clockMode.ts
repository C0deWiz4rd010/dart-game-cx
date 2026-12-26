import { fieldById } from '../../rules/board';
import { lampsOf } from '../../rules/lamps';
import { paint, wedge } from './lights';
import type { ModeEngine } from '../modeEngine';

/** Verlangte Zahlen der Reihe nach, 25 steht für das Bull. */
export const CLOCK_NUMBERS: readonly number[] = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];

export interface ClockState {
  /** Getroffene Zahlen je Platz, zugleich die Stelle der nächsten in `CLOCK_NUMBERS`. */
  done: number[];
}

/** 1 bis 20, dann das Bull. Doppel und Triple zählen als Treffer, überspringen aber keine Zahl. */
export const clockMode: ModeEngine<ClockState> = {
  id: 'clock',
  init: (_format, seats) => ({ done: Array.from({ length: seats }, () => 0) }),
  beginVisit: (state) => state,
  applyDart: (state, seat, dart) => {
    const hit = fieldById(dart.fieldId).segment === CLOCK_NUMBERS[state.done[seat]];
    const done = hit ? state.done.map((count, i) => (i === seat ? count + 1 : count)) : state.done;
    const won = done[seat] === CLOCK_NUMBERS.length;
    return { state: { done }, verdict: { kind: hit ? 'hit' : 'miss' }, visitOver: won, unitWonBy: won ? seat : null, sessionOver: false };
  },
  lights: ({ done }, seat) => {
    const next = CLOCK_NUMBERS[done[seat]] as number | undefined;
    // Was schon getroffen ist, leuchtet in der eigenen Farbe.
    return { targets: next === undefined ? [] : wedge(next), painted: paint(CLOCK_NUMBERS.slice(0, done[seat]).map((n) => [lampsOf(`D${n}`), seat])) };
  },
  leader: ({ done }) => done.indexOf(Math.max(...done))
};
