// Zufall mit festem Startwert je Dart. Gleicher Schlüssel, gleiches Ergebnis, egal wie schnell gespielt wird.

/** `show` ist reine Optik und darf in kein Ergebnis einfließen. */
export type Purpose = 'skill' | 'settle' | 'sway' | 'mood' | 'show';

export interface DartKey {
  matchSeed: number;
  leg: number;
  visit: number;
  seat: number;
  dart: 0 | 1 | 2;
}

export interface Rng {
  /** 0 bis unter 1. */
  next(): number;
  /** Normalverteilt mit Mittel 0 und Streuung 1, verbraucht immer genau zwei Zahlen. */
  gauss(): number;
}

const PURPOSES: readonly Purpose[] = ['skill', 'settle', 'sway', 'mood', 'show'];

export const createRng = (seed: number): Rng => {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    gauss: () => {
      const radius = Math.sqrt(-2 * Math.log(1 - next()));
      return radius * Math.cos(2 * Math.PI * next());
    }
  };
};

export const hashInts = (...values: number[]): number => {
  let h = 0x811c9dc5;
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 0x01000193);
    h ^= h >>> 15;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
  }
  return h >>> 0;
};

export const streamFor = (key: DartKey, purpose: Purpose): Rng =>
  createRng(hashInts(key.matchSeed, key.leg, key.visit, key.seat, key.dart, PURPOSES.indexOf(purpose)));

/** Einzige Stelle mit echtem Zufall. */
export const newMatchSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0];
