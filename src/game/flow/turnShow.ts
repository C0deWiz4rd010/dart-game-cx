import type { ClipId, Expression } from '../characters/types';
import type { NerveMood } from '../ai/nerves';
import type { RivalTraits } from '../ai/roster';
import { DARTS_PER_VISIT } from '../rules/x01';

export type TurnStyle = 'full' | 'compact';

/** Was im Zug des Gegners vor der Kamera passiert. */
export type ShotId = 'aim' | 'rival' | 'impact' | 'reaction' | 'compact';

export interface TurnPace {
  /** Zeit vom Aufstellen bis zum Loslassen, beim ersten Dart mit Auftritt. */
  firstMs: number;
  nextMs: number;
  /** So lange bleibt der Einschlag stehen. */
  landedMs: number;
  visitEndMs: number;
}

export const PACE: Record<TurnStyle, TurnPace> = {
  full: { firstMs: 1500, nextMs: 800, landedMs: 350, visitEndMs: 1400 },
  compact: { firstMs: 420, nextMs: 330, landedMs: 110, visitEndMs: 370 }
};

/** Auch der gemütlichste Gegner braucht nicht länger. */
export const TURN_LIMIT_MS: Record<TurnStyle, number> = { full: 7500, compact: 3200 };

export type Tempo = RivalTraits['tempo'];
/** Wie lange jemand anlegt, als Anteil der üblichen Zeit. Einschlag und Reaktion bleiben für alle gleich. */
const AIMING: Record<Tempo, number> = { slow: 1.15, normal: 1, fast: 0.8 };

/** Noch schneller, und die Wurfbewegung liefe mehr als doppelt so schnell ab. */
const SHORTEST_MS = 310;

/** Zeit vom Aufstellen bis zum Loslassen. */
export const aimMs = (style: TurnStyle, dart: number, tempo: Tempo): number => Math.max(Math.round(PACE[style][dart === 0 ? 'firstMs' : 'nextMs'] * AIMING[tempo]), SHORTEST_MS);

/** So lange steht der Sieger nach seiner Geste noch im Bild, dann erscheint die Ergebniskarte. */
export const WINNER_HOLD_MS = 600;
/** So lange ist ein eigener großer Moment im Bild. Vorspulen geht jederzeit. */
export const MOMENT_MS = 1500;

export interface StyleInput {
  /** Aufnahmen dieses Gegners im laufenden Match, ab 0. */
  visit: number;
  canFinish: boolean;
  /** Auf Doppel wird er unruhig, und jetzt ist eins fällig. */
  nervous?: boolean;
  /** Was der Druck gerade mit ihm macht. */
  mood?: NerveMood;
  /** Weniger Bewegung und schwache Geräte zeigen immer die kurze Fassung. */
  calm: boolean;
  tempo: Tempo;
}

/** Voll inszeniert werden nur der erste Zug und Finish-Chancen, sonst zieht sich das Match. */
export const turnStyle = ({ visit, canFinish, calm }: Omit<StyleInput, 'tempo'>): TurnStyle => (!calm && (visit === 0 || canFinish) ? 'full' : 'compact');

/** Wann die Wurfbewegung beginnt, damit die Hand genau am Ende der Zeit loslässt. Reicht die Zeit nicht, läuft sie schneller. */
export const throwCue = (paceMs: number, releaseMs: number): { startMs: number; timeScale: number } => {
  const startMs = Math.max(paceMs - releaseMs, 0);
  return { startMs, timeScale: releaseMs / (paceMs - startMs) };
};

export interface Mood {
  clip: ClipId | null;
  expression: Expression;
  /** Verdient ein eigenes Bild. */
  big: boolean;
}

export interface VisitResult {
  score: number;
  bust: boolean;
  won: boolean;
  /** Das Leg lag in Reichweite und wurde vergeben. */
  missed?: boolean;
}

/** Im Stechen zählt nur der Abstand zur Mitte. Ein Dart im Bull fühlt sich an wie eine starke Aufnahme. */
export const playoffResult = (mm: number | null): VisitResult => ({ score: mm === null || mm > 150 ? 0 : mm <= 22 ? 100 : mm <= 45 ? 60 : 30, bust: false, won: false });

const mood = (clip: ClipId | null, expression: Expression, big = false): Mood => ({ clip, expression, big });

/** Wie der Gegner seine eigene Aufnahme findet. */
export const ownMood = ({ score, bust, won }: VisitResult): Mood => {
  if (won) return mood('win', 'cheer', true);
  if (bust) return mood('bust', 'angry', true);
  if (score === 180) return mood('c180', 'cheer', true);
  if (score >= 100) return mood('good', 'grin', true);
  if (score >= 60) return mood('good', 'smile');
  if (score < 20) return mood('miss', 'sad');
  return mood(null, 'neutral');
};

/** Eigene Aufnahmen bekommen nur dann ein Bild, wenn wirklich etwas passiert ist. Sonst wartet man bloß darauf, weiterzuwerfen. */
export const humanMood = (result: VisitResult): Mood | null => (result.won || result.bust || result.score === 180 ? ownMood(result) : null);

/** So sieht er aus, wenn ihm der Druck zusetzt oder guttut. */
export const FACES: Partial<Record<NerveMood, Expression>> = { tense: 'nervous', cracked: 'nervous', angry: 'angry', lit: 'grin' };

/** Wie er die Aufnahme des Spielers findet. Unter Druck verrät ihn sein Gesicht. */
export const watchMood = ({ score, bust, won }: VisitResult, nerves: NerveMood = 'calm'): Mood => {
  const face = FACES[nerves];
  if (!won && !bust && face && score >= 20) return mood(null, face);
  if (won) return mood('lose', 'sad', true);
  if (bust) return mood(null, 'smug');
  if (score >= 100) return mood(null, 'shocked');
  if (score < 20) return mood(null, 'grin');
  return mood(null, 'neutral');
};

/** Dauer einer ganzen Aufnahme, wenn niemand vorspult. */
export const turnMs = (style: TurnStyle, flightsMs: readonly number[], tempo: Tempo = 'normal'): number => {
  const pace = PACE[style];
  return (
    aimMs(style, 0, tempo) +
    (Math.min(flightsMs.length, DARTS_PER_VISIT) - 1) * aimMs(style, 1, tempo) +
    flightsMs.reduce((sum, ms) => sum + ms + pace.landedMs, 0) +
    pace.visitEndMs
  );
};
