export interface RivalTraits {
  /** Schwankung der Streuung von Aufnahme zu Aufnahme (Standardabweichung, 0,1 = rund 10 %). */
  moodSwing: number;
  /** Zusätzliche Streuung beim Wurf auf ein Schlussdoppel. */
  doublePressure: number;
  /** Weniger Streuung, sobald der Gegner kurz vor dem Ende steht. */
  clutch: number;
  scoringAim: 'best' | 'T20';
  tempo: 'slow' | 'normal' | 'fast';
}

export interface RivalSpec {
  id: string;
  name: string;
  /** Drei-Dart-Schnitt bei 501 mit Doppel-Out. */
  strength: number;
  /** Streuung je Achse ohne Laune und Druck. Gelöst mit tools/balance/solveSigma.mjs, nach jeder Änderung an Eigenheiten neu rechnen. */
  sigmaMm: number;
  traits: RivalTraits;
}

export const RIVALS: readonly RivalSpec[] = [
  { id: 'heinz', name: 'Heinz', strength: 28, sigmaMm: 38.4, traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow' } },
  { id: 'mia', name: 'Mia', strength: 32, sigmaMm: 34.3, traits: { moodSwing: 0.3, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast' } },
  { id: 'kalle', name: 'Kalle', strength: 36, sigmaMm: 27.2, traits: { moodSwing: 0.1, doublePressure: 0, clutch: 0, scoringAim: 'T20', tempo: 'slow' } },
  { id: 'bruno', name: 'Bruno', strength: 45, sigmaMm: 19.4, traits: { moodSwing: 0.12, doublePressure: 0.35, clutch: 0, scoringAim: 'best', tempo: 'fast' } },
  { id: 'selma', name: 'Dr. Frost', strength: 57, sigmaMm: 16.7, traits: { moodSwing: 0.03, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal' } },
  { id: 'rex', name: 'Rex', strength: 75, sigmaMm: 12.4, traits: { moodSwing: 0.08, doublePressure: 0, clutch: 0.15, scoringAim: 'best', tempo: 'normal' } }
];

export const rivalById = (id: string): RivalSpec => {
  const rival = RIVALS.find((entry) => entry.id === id);
  if (!rival) throw new Error(`Unbekannter Gegner: ${id}`);
  return rival;
};
