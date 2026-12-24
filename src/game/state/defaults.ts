import { barrelById } from '../throw/dartStats';
import { DEFAULT_LOADOUT, type DartLoadout } from '../save/schema';
import type { ChallengeState, DartConfig, GameMode, ModeState } from './types';

/** Übersetzt die gespeicherte Ausrüstung in das Aussehen des Modells. */
export const dartLook = (loadout: DartLoadout): DartConfig => ({
  tipShape: loadout.tipShape,
  tipColor: loadout.colors.tip,
  barrelShape: barrelById(loadout.barrelId).shape,
  barrelColor: loadout.colors.barrel,
  gripPattern: loadout.gripPattern,
  shaftColor: loadout.colors.shaft,
  shaftTransparency: 0.25,
  flightShape: loadout.flightShape,
  flightColor: loadout.colors.flight,
  flightPattern: loadout.flightPattern
});

export const DEFAULT_DART: DartConfig = dartLook(DEFAULT_LOADOUT);

export const createInitialModeState = (mode: GameMode): ModeState => {
  if (mode === 'score301') {
    return { scoreLeft: 301, currentScore: 0, throwsLeftInTurn: 3, round: 1 };
  }

  if (mode === 'score501') {
    return { scoreLeft: 501, currentScore: 0, throwsLeftInTurn: 3, round: 1 };
  }

  return { scoreLeft: null, currentScore: 0, throwsLeftInTurn: 3, round: 1 };
};

const challengeTargets = [
  { label: 'Triple 20', score: 60, segment: 20 },
  { label: 'Doppel 16', score: 32, segment: 16 },
  { label: 'Bull', score: 25, segment: null },
  { label: 'Bullseye', score: 50, segment: null },
  { label: 'Triple 19', score: 57, segment: 19 },
  { label: 'Doppel 10', score: 20, segment: 10 }
];

export const createChallengeState = (): ChallengeState => {
  const target = challengeTargets[Math.floor(Math.random() * challengeTargets.length)];
  return {
    targetLabel: target.label,
    targetScore: target.score,
    targetSegment: target.segment,
    timeLeft: 45,
    throwsLeft: 9,
    streak: 0
  };
};
