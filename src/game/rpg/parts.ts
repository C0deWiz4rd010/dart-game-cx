import type { DartSet } from '../darts/catalogue';
import type { StatId } from './state';

export const PART_KINDS = ['tip', 'shaft', 'flight'] as const;
export type PartKind = (typeof PART_KINDS)[number];

/** Gewählte Teile, `null` ist das Teil, mit dem das Set kam. */
export type Parts = Record<PartKind, string | null>;
export const NO_PARTS: Parts = { tip: null, shaft: null, flight: null };

export interface Part {
  id: string;
  kind: PartKind;
  /** Jedes Teil verschiebt nur: ein Wert hinauf, ein anderer genauso weit hinunter. */
  up: StatId;
  down: StatId;
  /** Was sich am Modell ändert. */
  look: { tip?: DartSet['tip']['shape']; shaft?: Pick<DartSet['shaft'], 'shape' | 'lengthMm'>; flight?: DartSet['flight']['shape'] };
}

export const PART_SHIFT = 3;

/** Je fünf Teile und das eigene des Sets, also sechs zur Auswahl. */
export const PARTS: readonly Part[] = [
  { id: 'nadelspitze', kind: 'tip', up: 'precision', down: 'forgiveness', look: { tip: 'needle' } },
  { id: 'griffspitze', kind: 'tip', up: 'forgiveness', down: 'precision', look: { tip: 'grip' } },
  { id: 'kegelspitze', kind: 'tip', up: 'speed', down: 'forgiveness', look: { tip: 'classic' } },
  { id: 'ringspitze', kind: 'tip', up: 'stability', down: 'speed', look: { tip: 'rings' } },
  { id: 'stufenspitze', kind: 'tip', up: 'speed', down: 'precision', look: { tip: 'stepped' } },
  { id: 'kurzschaft', kind: 'shaft', up: 'speed', down: 'stability', look: { shaft: { shape: 'cone', lengthMm: 32 } } },
  { id: 'langschaft', kind: 'shaft', up: 'stability', down: 'speed', look: { shaft: { shape: 'straight', lengthMm: 48 } } },
  { id: 'rillenschaft', kind: 'shaft', up: 'forgiveness', down: 'stability', look: { shaft: { shape: 'ribbed', lengthMm: 40 } } },
  { id: 'perlenschaft', kind: 'shaft', up: 'precision', down: 'speed', look: { shaft: { shape: 'beaded', lengthMm: 42 } } },
  { id: 'kelchschaft', kind: 'shaft', up: 'stability', down: 'forgiveness', look: { shaft: { shape: 'flared', lengthMm: 36 } } },
  { id: 'breitfluegel', kind: 'flight', up: 'stability', down: 'precision', look: { flight: 'standard' } },
  { id: 'schmalfluegel', kind: 'flight', up: 'speed', down: 'precision', look: { flight: 'slim' } },
  { id: 'tropfenfluegel', kind: 'flight', up: 'precision', down: 'speed', look: { flight: 'pear' } },
  { id: 'fledermausfluegel', kind: 'flight', up: 'forgiveness', down: 'precision', look: { flight: 'bat' } },
  { id: 'rautenfluegel', kind: 'flight', up: 'stability', down: 'speed', look: { flight: 'diamond' } }
];

export const partById = (id: string | null): Part | null => PARTS.find((part) => part.id === id) ?? null;
export const partsOf = (parts: Parts): Part[] => PART_KINDS.flatMap((kind) => partById(parts[kind]) ?? []);
/** Kennung im Laden. */
export const partKey = (id: string): string => `teil:${id}`;
