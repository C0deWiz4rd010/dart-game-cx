import { fieldById, SEGMENTS, type Field } from '../../rules/board';
import { lampsOf } from '../../rules/lamps';
import type { ScoredDart } from '../../rules/x01';
import type { ModeLights, Tint } from '../modeEngine';

/** Alle Lampen einer Zahl, 25 ist das ganze Bull. */
export const wedge = (n: number): readonly number[] => lampsOf(`S${n}`, true);

export const paint = (list: readonly (readonly [readonly number[], Tint])[]): Map<number, Tint> =>
  new Map(list.flatMap(([lamps, tint]) => lamps.map((lamp): [number, Tint] => [lamp, tint])));

export const only = (targets: readonly number[]): ModeLights => ({ targets, painted: new Map() });

/** 1 einfach, 2 Doppel oder Bull, 3 Triple, 0 daneben. */
export const powerOf = ({ ring, isDouble }: Field): number => (ring === 'miss' ? 0 : ring === 'triple' ? 3 : isDouble ? 2 : 1);

export const fieldOf = (dart: ScoredDart): Field => fieldById(dart.fieldId);

/** Schritte im Uhrzeigersinn bis zur anderen Zahl, von -9 bis 10. Fürs Bull `null`. */
export const stepsBetween = (from: number, to: number | null): number | null => {
  const [a, b] = [SEGMENTS.indexOf(from), SEGMENTS.indexOf(to ?? 0)];
  if (a < 0 || b < 0) return null;
  const by = (b - a + 20) % 20;
  return by > 10 ? by - 20 : by;
};
