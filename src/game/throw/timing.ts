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
  ringIndex: number;
}

export const evaluateTiming = (holdMs: number, calibrationMs: number, windowMs: number, assist: Assist): TimingResult => {
  const ringIndex = Math.max(Math.round((holdMs - FIRST_RING_MS) / RING_EVERY_MS), 0);
  const rawMs = holdMs - (FIRST_RING_MS + ringIndex * RING_EVERY_MS);
  const errorMs = rawMs - calibrationMs;
  const beyond = Math.min(Math.max(Math.abs(errorMs) - windowMs * assist.window, 0), TUNING.maxEffectiveMs);
  return { rawMs, errorMs, effectiveMs: beyond === 0 ? 0 : Math.sign(errorMs) * beyond * assist.timing, ringIndex };
};

const MAX_SAMPLES = 20;
const MIN_SAMPLES = 5;
const MAX_SAMPLE_MS = 150;
const MAX_OFFSET_MS = 60;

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
