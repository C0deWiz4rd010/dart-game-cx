import { namesText } from '../../ui/texts/names';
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
  { id: 'heinz', name: namesText.heinz, strength: 28, sigmaMm: 38.4, softSigmaMm: 44.3, dart: 'ankerwache', traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.75 } },
  { id: 'mia', name: namesText.mia, strength: 32, sigmaMm: 34.3, softSigmaMm: 40.5, dart: 'neonregen', traits: { moodSwing: 0.3, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.3, temper: 'bloom' } },
  { id: 'kalle', name: namesText.kalle, strength: 36, sigmaMm: 27.2, softSigmaMm: 31.4, dart: 'brummbaer', traits: { moodSwing: 0.1, doublePressure: 0, clutch: 0, scoringAim: 'T20', tempo: 'slow', nerve: 0.55 } },
  { id: 'bruno', name: namesText.bruno, strength: 45, sigmaMm: 19.4, softSigmaMm: 22, dart: 'dampfhammer', traits: { moodSwing: 0.12, doublePressure: 0.35, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.4 } },
  { id: 'selma', name: namesText.selma, strength: 57, sigmaMm: 16.7, softSigmaMm: 18.8, dart: 'bergkristall', traits: { moodSwing: 0.03, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal', nerve: 0.95 } },
  { id: 'rex', name: namesText.rex, strength: 75, sigmaMm: 12.4, softSigmaMm: 13.9, dart: 'thronfolger', traits: { moodSwing: 0.08, doublePressure: 0, clutch: 0.15, scoringAim: 'best', tempo: 'normal', nerve: 0.7, temper: 'rage' } }
];

/** Wer zuerst nur im Turnier und in der Kneipenliga mitspielt. Frei wählen lässt sich, wen man schon getroffen hat, siehe `album/rivals.ts`. */
export const GUEST_RIVALS: readonly RivalSpec[] = [
  { id: 'paul', name: namesText.paul, strength: 38, sigmaMm: 25.3, softSigmaMm: 28.9, dart: 'stammgast', traits: { moodSwing: 0.04, doublePressure: 0.12, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.35 } },
  { id: 'jule', name: namesText.jule, strength: 41, sigmaMm: 25.2, softSigmaMm: 28.7, dart: 'drachenglut', traits: { moodSwing: 0.15, doublePressure: 0, clutch: 0.06, scoringAim: 'best', tempo: 'fast', nerve: 0.7 } },
  { id: 'uwe', name: namesText.uwe, strength: 43, sigmaMm: 22.6, softSigmaMm: 25.8, dart: 'uhrwerk', traits: { moodSwing: 0.2, doublePressure: 0, clutch: 0, scoringAim: 'T20', tempo: 'normal', nerve: 0.6 } },
  { id: 'joerg', name: namesText.joerg, strength: 47, sigmaMm: 19.9, softSigmaMm: 22.4, dart: 'haifischbecken', traits: { moodSwing: 0.1, doublePressure: 0.15, clutch: 0, scoringAim: 'best', tempo: 'normal', nerve: 0.65 } },
  { id: 'gerda', name: namesText.gerda, strength: 50, sigmaMm: 19.4, softSigmaMm: 22, dart: 'waldlaeufer', traits: { moodSwing: 0.02, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.85 } },
  { id: 'ronny', name: namesText.ronny, strength: 52, sigmaMm: 19, softSigmaMm: 21.6, dart: 'nordlicht', traits: { moodSwing: 0.24, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.2 } }
];

/** Leute von auswärts. In der Kneipenliga und später im Hafen, im Festzelt und im Palast. */
export const TOUR_RIVALS: readonly RivalSpec[] = [
  { id: 'willi', name: namesText.willi, strength: 40, sigmaMm: 27.5, softSigmaMm: 31.4, dart: 'lebkuchenherz', traits: { moodSwing: 0.18, doublePressure: 0, clutch: 0.22, scoringAim: 'best', tempo: 'slow', nerve: 0.9 } },
  { id: 'pia', name: namesText.pia, strength: 44, sigmaMm: 23.5, softSigmaMm: 26.9, dart: 'pixelpfeil', traits: { moodSwing: 0.3, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 0.35 } },
  { id: 'enno', name: namesText.enno, strength: 49, sigmaMm: 19.9, softSigmaMm: 22.4, dart: 'klabauter', traits: { moodSwing: 0.02, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.95 } },
  { id: 'violetta', name: namesText.violetta, strength: 55, sigmaMm: 17.5, softSigmaMm: 19.8, dart: 'mitternacht', traits: { moodSwing: 0.12, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal', nerve: 0.6, temper: 'bloom' } },
  { id: 'buchhalter', name: namesText.buchhalter, strength: 63, sigmaMm: 15.1, softSigmaMm: 16.8, dart: 'nadeloehr', traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'slow', nerve: 0.45 } },
  { id: 'kron', name: namesText.kron, strength: 82, sigmaMm: 11.2, softSigmaMm: 12.5, dart: 'kronjuwel', traits: { moodSwing: 0.05, doublePressure: 0, clutch: 0.1, scoringAim: 'best', tempo: 'normal', nerve: 0.97 } }
];

/** Wer nur in der Spielhalle antritt. In der Auswahl der Kneipe stehen sie nicht. */
export const ARCADE_RIVALS: readonly RivalSpec[] = [
  { id: 'lotte', name: namesText.lotte, strength: 66, sigmaMm: 14.4, softSigmaMm: 15.9, dart: 'highscore', traits: { moodSwing: 0.04, doublePressure: 0, clutch: 0.08, scoringAim: 'best', tempo: 'normal', nerve: 0.85 } },
  { id: 'dartomat', name: namesText.dartomat, strength: 68, sigmaMm: 14, softSigmaMm: 15.4, dart: 'laserlicht', traits: { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'fast', nerve: 1 } }
];

/** Alle, die es gibt. */
export const EVERYONE: readonly RivalSpec[] = [...RIVALS, ...GUEST_RIVALS, ...TOUR_RIVALS, ...ARCADE_RIVALS];

/** Der eigene Geist hat keinen Gegner dahinter, er wirft in normalem Tempo. */
export const tempoOf = (id: string | null): RivalTraits['tempo'] => EVERYONE.find((entry) => entry.id === id)?.traits.tempo ?? 'normal';

export const isRival = (id: string): boolean => EVERYONE.some((entry) => entry.id === id);

export const rivalById = (id: string): RivalSpec => {
  const rival = EVERYONE.find((entry) => entry.id === id);
  if (!rival) throw new Error(`Unbekannter Gegner: ${id}`);
  return rival;
};
