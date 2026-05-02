import type {
  ChallengeState,
  DartConfig,
  GameMode,
  ModeState,
  PersistedState,
  Settings
} from './types';

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  musicEnabled: false,
  vibrationEnabled: true,
  quality: 'high',
  sensitivity: 1,
  handedness: 'right',
  reducedMotion: false,
  bustEnabled: true
};

export const DEFAULT_DART: DartConfig = {
  name: 'Strike One',
  tipShape: 'classic',
  tipLength: 0.62,
  tipColor: '#bfc8cf',
  barrelShape: 'straight',
  barrelLength: 1,
  barrelThickness: 0.22,
  barrelColor: '#d79b54',
  gripPattern: 'ring',
  shaftLength: 0.75,
  shaftColor: '#7cd8ff',
  shaftTransparency: 0.25,
  flightShape: 'kite',
  flightColor: '#4af6ac',
  flightPattern: 'stripe',
  weight: 23,
  stability: 68,
  speed: 66,
  precision: 70,
  forgiveness: 64
};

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
  { label: 'Treble 20', score: 60, segment: 20 },
  { label: 'Double 16', score: 32, segment: 16 },
  { label: 'Bull', score: 25, segment: null },
  { label: 'Bullseye', score: 50, segment: null },
  { label: 'Treble 19', score: 57, segment: 19 },
  { label: 'Double 10', score: 20, segment: 10 }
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

export const defaultPersistedState = (): PersistedState => ({
  settings: { ...DEFAULT_SETTINGS },
  dartConfig: { ...DEFAULT_DART },
  tutorialSeen: false,
  bestScores: {
    training: 0,
    score301: 0,
    score501: 0,
    challenge: 0
  }
});
