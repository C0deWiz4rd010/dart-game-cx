import type { Assist } from './assist';
import { TUNING } from './dartStats';

export type InputKind = 'touch' | 'mouse' | 'key';

export const FIRST_RING_MS = 1000;
export const RING_EVERY_MS = 1200;
export const ABORT_BEFORE_MS = 400;

/** 0 = Ring weit offen, 1 = geschlossen. Danach beginnt der nächste. */
export const ringProgress = (holdMs: number): number => {
  if (holdMs <= FIRST_RING_MS) return Math.max(holdMs, 0) / FIRST_RING_MS;
  const rest = (holdMs - FIRST_RING_MS) % RING_EVERY_MS;
  return rest === 0 ? 1 : rest / RING_EVERY_MS;
};

export interface TimingResult {
  /** Abstand zum nächsten Ringschluss ohne Kalibrierung. Plus = zu spät. */
  rawMs: number;
  errorMs: number;
  /** Was davon nach Zeitfenster und Hilfe noch wirkt. */
  effectiveMs: number;
  /** Was über die Obergrenze hinausgeht. Es verreißt den Dart, statt ihn immer gleich weit zu versetzen. */
  excessMs: number;
  ringIndex: number;
  /** Bei dieser Wurfhilfe zählt die Zeit nicht. */
  untimed?: true;
}

export const evaluateTiming = (holdMs: number, calibrationMs: number, windowMs: number, assist: Assist): TimingResult => {
  const ringIndex = Math.max(Math.round((holdMs - FIRST_RING_MS) / RING_EVERY_MS), 0);
  const rawMs = holdMs - (FIRST_RING_MS + ringIndex * RING_EVERY_MS);
  // Der Ausgleich hilft nur. Wer genau bei Grün loslässt, wird nicht für frühere Würfe bestraft.
  const errorMs = Math.abs(rawMs) < Math.abs(rawMs - calibrationMs) ? rawMs : rawMs - calibrationMs;
  const over = Math.max(Math.abs(errorMs) - windowMs * assist.window, 0);
  const beyond = Math.min(over, TUNING.maxEffectiveMs);
  return { rawMs, errorMs, effectiveMs: beyond === 0 ? 0 : Math.sign(errorMs) * beyond * assist.timing, excessMs: (over - beyond) * assist.timing, ringIndex, ...(assist.timing === 0 && { untimed: true as const }) };
};

/** Wenige Würfe, damit der Ausgleich schnell nachlässt, wenn jemand es besser macht. */
const MAX_SAMPLES = 9;
const MIN_SAMPLES = 5;
const MAX_SAMPLE_MS = 150;
const MAX_OFFSET_MS = 40;

/** Gleicht die feste Verzögerung von Gerät und Person aus, je Eingabeart getrennt. */
export class Calibration {
  private samples: number[];

  constructor(samples: readonly number[] = []) {
    this.samples = samples.filter((ms) => Math.abs(ms) < MAX_SAMPLE_MS).slice(-MAX_SAMPLES);
  }

  add(rawMs: number): void {
    if (Math.abs(rawMs) < MAX_SAMPLE_MS) this.samples = [...this.samples, rawMs].slice(-MAX_SAMPLES);
  }

  get offsetMs(): number {
    if (this.samples.length < MIN_SAMPLES) return 0;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const half = sorted.length >> 1;
    const median = sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
    return Math.min(Math.max(median, -MAX_OFFSET_MS), MAX_OFFSET_MS);
  }

  toJSON(): number[] {
    return this.samples.map((ms) => Math.round(ms * 10) / 10);
  }
}
