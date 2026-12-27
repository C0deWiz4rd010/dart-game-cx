import type { RivalTraits } from './roster';

/**
 * Was ein Erzrivale vor dem nächsten Abend übt. Er sagt es, und genau das wirkt: klein und nur in diesem Match.
 * Gemessen mit `node tools/balance/practice.mjs`.
 */
export const PRACTICES = ['doppel', 'punkte', 'ruhe', 'nerven'] as const;
export type Practice = (typeof PRACTICES)[number];
export const isPractice = (value: unknown): value is Practice => PRACTICES.includes(value as Practice);

/** Faktor auf die Streuung bei Würfen aufs Schlussdoppel und bei allen anderen. */
const DOUBLE = 0.93;
const SCORING = 0.95;
/** Halb so viel Laune allein machte Mia schlechter, denn die guten Tage bringen die meisten Siege. Deshalb kommt etwas Genauigkeit dazu. */
const STEADY = 0.89;
/** Zusätzliche Ruhe, wenn du kurz vor dem Ende stehst. */
const NERVES = 0.07;

export const practised = (traits: RivalTraits, practice: Practice | undefined): RivalTraits =>
  practice === 'ruhe' ? { ...traits, moodSwing: traits.moodSwing / 2 } : practice === 'nerven' ? { ...traits, clutch: traits.clutch + NERVES } : traits;

export const practiceSpread = (practice: Practice | undefined, onDouble: boolean): number => (practice === 'ruhe' ? STEADY : practice === 'doppel' && onDouble ? DOUBLE : practice === 'punkte' && !onDouble ? SCORING : 1);

/** Nur wer stark schwankt, übt Ruhe. Bei allen anderen stimmte es nicht oder wirkte viel zu stark. */
const UNSTEADY = 0.2;
/** Zuerst kommt dran, was dieser Figur am meisten fehlt. */
export const practiceOf = ({ moodSwing, doublePressure }: RivalTraits, evening: number): Practice => {
  const first: Practice = doublePressure > 0 ? 'doppel' : moodSwing >= UNSTEADY ? 'ruhe' : 'punkte';
  const order = [first, ...(['nerven', 'doppel', 'punkte'] as const).filter((id) => id !== first)];
  return order[evening % order.length];
};
