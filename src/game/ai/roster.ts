export interface RivalTraits {
  /** Schwankung der Streuung von Aufnahme zu Aufnahme (Standardabweichung, 0,1 = rund 10 %). */
  moodSwing: number;
  /** Zusätzliche Streuung beim Wurf auf ein Schlussdoppel. */
  doublePressure: number;
  /** Weniger Streuung, sobald der Gegner kurz vor dem Ende steht. */
  clutch: number;
  scoringAim: 'best' | 'T20';
  tempo: 'slow' | 'normal' | 'fast';
  /** Nervenstärke, 1 lässt fast alles kalt. Wirkt nur in Matches mit Druck, siehe `nerves.ts`. */
  nerve: number;
  /** `bloom` blüht unter Druck auf, `rage` wird wütend und besser, bis zwei Patzer kommen. */
  temper?: 'bloom' | 'rage';
}

export interface RivalSpec {
  id: string;
  name: string;
  /** Drei-Dart-Schnitt bei 501 mit Doppel-Out. */
  strength: number;
  /** Streuung je Achse ohne Laune und Druck. Gelöst mit tools/balance/solveSigma.mjs, nach jeder Änderung an Eigenheiten neu rechnen. */
  sigmaMm: number;
  /** Dasselbe für die größere Scheibe des Automaten: node tools/balance/solveSigma.mjs 3000 soft */
  softSigmaMm: number;
  /** Dart-Set aus `darts/catalogue.ts`. Nur Aussehen und Klang, die Stärke steckt in `sigmaMm`. */
  dart: string;
  traits: RivalTraits;
}

export const RIVALS: readonly RivalSpec[] = [
  { id: 'heinz', name: 'Heinz', strength: 28, sigmaMm: 38.4, softSigmaMm: 44.3, dart: 'ankerwache', traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.75 } },
  { id: 'mia', name: 'Mia', strength: 32, sigmaMm: 34.3, softSigmaMm: 40.5, dart: 'neonregen', traits: { moodSwing: 0.3, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.3, temper: 'bloom' } },
  { id: 'kalle', name: 'Kalle', strength: 36, sigmaMm: 27.2, softSigmaMm: 31.4, dart: 'brummbaer', traits: { moodSwing: 0.1, doublePressure: 0, clutch: 0, scoringAim: 'T20', tempo: 'slow', nerve: 0.55 } },
  { id: 'bruno', name: 'Bruno', strength: 45, sigmaMm: 19.4, softSigmaMm: 22, dart: 'dampfhammer', traits: { moodSwing: 0.12, doublePressure: 0.35, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.4 } },
  { id: 'selma', name: 'Dr. Frost', strength: 57, sigmaMm: 16.7, softSigmaMm: 18.8, dart: 'bergkristall', traits: { moodSwing: 0.03, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal', nerve: 0.95 } },
  { id: 'rex', name: 'Rex', strength: 75, sigmaMm: 12.4, softSigmaMm: 13.9, dart: 'thronfolger', traits: { moodSwing: 0.08, doublePressure: 0, clutch: 0.15, scoringAim: 'best', tempo: 'normal', nerve: 0.7, temper: 'rage' } }
];

/** Wer nur in der Spielhalle antritt. In der Auswahl der Kneipe stehen sie nicht. */
export const ARCADE_RIVALS: readonly RivalSpec[] = [
  { id: 'lotte', name: 'Lotte', strength: 66, sigmaMm: 14.4, softSigmaMm: 15.9, dart: 'highscore', traits: { moodSwing: 0.04, doublePressure: 0, clutch: 0.08, scoringAim: 'best', tempo: 'normal', nerve: 0.85 } },
  { id: 'dartomat', name: 'DART-O-MAT', strength: 68, sigmaMm: 14, softSigmaMm: 15.4, dart: 'laserlicht', traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 1 } }
];

/** Der eigene Geist hat keinen Gegner dahinter, er wirft in normalem Tempo. */
export const tempoOf = (id: string | null): RivalTraits['tempo'] => [...RIVALS, ...ARCADE_RIVALS].find((entry) => entry.id === id)?.traits.tempo ?? 'normal';

export const isRival = (id: string): boolean => [...RIVALS, ...ARCADE_RIVALS].some((entry) => entry.id === id);

export const rivalById = (id: string): RivalSpec => {
  const rival = [...RIVALS, ...ARCADE_RIVALS].find((entry) => entry.id === id);
  if (!rival) throw new Error(`Unbekannter Gegner: ${id}`);
  return rival;
};
