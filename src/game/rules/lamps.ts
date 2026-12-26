import { SEGMENTS, fieldById, type FieldId } from './board';

/** Eine Lampe je Kunststoff-Segment, dazu eine hinter jeder Ziffer. Plätze in der Datentextur, deshalb eine Zweierpotenz. */
export const LAMP_SLOTS = 128;
/** Rand der Scheibe, er bleibt dunkel. */
export const DARK_LAMP = LAMP_SLOTS - 1;

/** Ringe von innen: 0 Bull, 1 äußeres Bull, 2 innen einfach, 3 Triple, 4 außen einfach, 5 Doppel, 6 Rand. */
export const lampAt = (ring: number, index: number): number => (ring < 2 ? ring : ring > 5 ? DARK_LAMP : 2 + (ring - 2) * SEGMENTS.length + index);

export const NUMBER_LAMP = 2 + 4 * SEGMENTS.length;
export const LAMP_COUNT = NUMBER_LAMP + SEGMENTS.length;

export interface Lamp {
  id: number;
  /** Ring wie bei `lampAt`, 6 steht für die Ziffer. */
  ring: number;
  /** Platz im Uhrzeigersinn ab der 20, beim Bull 0. */
  index: number;
}

export const ALL_LAMPS: readonly Lamp[] = Array.from({ length: LAMP_COUNT }, (_, id) =>
  id < 2 ? { id, ring: id, index: 0 } : { id, ring: 2 + Math.floor((id - 2) / SEGMENTS.length), index: (id - 2) % SEGMENTS.length }
);

/** Lampen eines Feldes. Beim einfachen Feld sind es beide Teile, `whole` nimmt das ganze Segment. */
export const lampsOf = (id: FieldId, whole = false): readonly number[] => {
  const { ring, segment } = fieldById(id);
  if (segment === null) return [];
  if (segment === 25) return ring === 'bull' && !whole ? [0] : whole ? [0, 1] : [1];
  const index = SEGMENTS.indexOf(segment);
  const rings = whole ? [2, 3, 4, 5] : ring === 'single' ? [2, 4] : ring === 'triple' ? [3] : [5];
  return rings.map((r) => lampAt(r, index));
};
