import type { FieldId } from '../../rules/board';
import { streamFor } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';

export const CHALLENGE_TARGETS: readonly FieldId[] = ['T20', 'D16', 'S25', 'D25', 'T19', 'D10'];
export const CHALLENGE_LIMIT_MS = 45_000;
export const CHALLENGE_DARTS = 9;

export interface ChallengeState {
  seed: number;
  target: FieldId;
  /** Darts, die für dieses Ziel noch bleiben. */
  dartsLeft: number;
  /** Getroffene Ziele in Folge. Zugleich das Ergebnis, denn das erste verpasste Ziel beendet den Versuch. */
  streak: number;
}

/** Nach einem Treffer kommt immer ein anderes Feld, sonst sähe es aus, als hätte der Treffer nicht gezählt. */
const nextTarget = (seed: number, round: number, previous: FieldId | null): FieldId => {
  const choices = CHALLENGE_TARGETS.filter((id) => id !== previous);
  const roll = streamFor({ matchSeed: seed, leg: 0, visit: round, seat: 0, dart: 0 }, 'mood').next();
  return choices[Math.floor(roll * choices.length)];
};

/** Das angesagte Feld mit höchstens neun Darts und vor Ablauf der Zeit treffen, dann folgt das nächste. */
export const challengeMode: ModeEngine<ChallengeState> = {
  id: 'challenge',
  init: (_format, _seats, seed) => ({ seed, target: nextTarget(seed, 0, null), dartsLeft: CHALLENGE_DARTS, streak: 0 }),
  beginVisit: (state) => state,
  applyDart: (state, _seat, dart) => {
    if (dart.fieldId === state.target) {
      const streak = state.streak + 1;
      return {
        state: { ...state, streak, target: nextTarget(state.seed, streak, state.target), dartsLeft: CHALLENGE_DARTS },
        verdict: { kind: 'hit' },
        visitOver: false,
        unitWonBy: null,
        sessionOver: false,
        restartClock: true
      };
    }
    const dartsLeft = state.dartsLeft - 1;
    return { state: { ...state, dartsLeft }, verdict: { kind: 'miss' }, visitOver: false, unitWonBy: null, sessionOver: dartsLeft === 0 };
  },
  timeLimitMs: () => CHALLENGE_LIMIT_MS,
  onTimeout: (state) => ({ state, verdict: { kind: 'miss' }, visitOver: true, unitWonBy: null, sessionOver: true })
};
