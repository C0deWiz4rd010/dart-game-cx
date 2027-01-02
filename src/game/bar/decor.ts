import type { CareerState } from '../save/schema';
import { RANSOM } from '../tale/chapters';
import type { SideId } from '../tale/sides';
import { flagsOf, jarOf, taleOf } from '../tale/tale';
import type { Block, FloorPlan, Spot } from './floor';

export type DecorId = 'teppich' | 'lichterkette' | 'hirsch' | 'hund' | 'automat' | 'aquarium' | 'gurkenglas' | 'urkunde' | 'pinnwand' | 'pluesch' | 'schild' | 'leuchtboden' | 'discokugel';

/** Ein Körper, in den die Kamera nicht fahren darf. */
export interface Solid extends Block {
  minY: number;
  maxY: number;
}

export interface Decor {
  id: DecorId;
  /** Ohne Angabe steht es in der Kneipe. */
  site?: 'spielhalle';
  /** Netze in `einrichtung.glb`. Für die Spielhalle baut `ArcadeDecor` sie selbst. */
  parts: readonly string[];
  at: Spot;
  /** Von hier sieht man es gut. */
  stand: Spot;
  /** Steht tief: Die Kamera schaut an der eigenen Figur vorbei. */
  low?: boolean;
  /** Platz am Boden, wo man nicht durchkann. */
  block?: Block;
  solid?: Solid;
  /** Steht auf dem Tresen. */
  counter?: true;
  /** Schatten am Boden: halbe Breite und Tiefe. */
  shadow?: readonly [number, number];
}

/** Kaufbare Stücke für die Bar, Lage wie in `tools/blender/einrichtung.py`. Preise stehen in `UNLOCKS`. */
export const DECOR: readonly Decor[] = [
  { id: 'teppich', low: true, parts: ['teppich'], at: { x: 0, z: 3.5 }, stand: { x: 0.35, z: 2.1 } },
  { id: 'lichterkette', parts: ['lichterkette'], at: { x: 0, z: 4.6 }, stand: { x: 0.6, z: 1.6 } },
  { id: 'hirsch', parts: ['hirsch'], at: { x: 0, z: 0 }, stand: { x: 0, z: 2.6 } },
  { id: 'hund', low: true, parts: ['korb', 'hund'], at: { x: 1.37, z: 0.36 }, stand: { x: 0.75, z: 2.2 }, block: { minX: 1.1, maxX: 1.64, minZ: -0.1, maxZ: 0.63 }, shadow: [0.36, 0.36] },
  {
    id: 'automat', low: true, parts: ['automat'], at: { x: -1.66, z: 0.3 }, stand: { x: -1.35, z: 1.6 }, shadow: [0.44, 0.46],
    block: { minX: -1.99, maxX: -1.33, minZ: -0.1, maxZ: 0.67 }, solid: { minX: -2.09, maxX: -1.23, minY: 0, maxY: 1.8, minZ: -0.1, maxZ: 0.77 }
  },
  {
    id: 'aquarium', low: true, parts: ['aquarium'], at: { x: 4.17, z: 2.3 }, stand: { x: 3.1, z: 1.65 }, shadow: [0.34, 0.74],
    block: { minX: 3.94, maxX: 4.5, minZ: 1.72, maxZ: 2.88 }, solid: { minX: 3.84, maxX: 4.5, minY: 0, maxY: 1.36, minZ: 1.62, maxZ: 2.98 }
  },
  { id: 'gurkenglas', low: true, counter: true, parts: ['gurkenglas'], at: { x: 0.3, z: 5.04 }, stand: { x: 0.35, z: 3.9 } },
  { id: 'urkunde', parts: ['urkunde'], at: { x: 0, z: 6.4 }, stand: { x: 0.2, z: 3.6 } },
  { id: 'pinnwand', parts: ['pinnwand'], at: { x: -2, z: 0 }, stand: { x: -1.1, z: 2 } },
  // Zieht mit den Plüschtieren ein, `PlushGuests` verteilt sie im Raum.
  { id: 'pluesch', low: true, parts: [], at: { x: 4.2, z: 2.3 }, stand: { x: 2.9, z: 2 } },
  { id: 'schild', site: 'spielhalle', parts: [], at: { x: 4.9, z: 3.05 }, stand: { x: 1.6, z: 2.2 } },
  { id: 'leuchtboden', site: 'spielhalle', low: true, parts: [], at: { x: 0, z: 1.3 }, stand: { x: 0.3, z: 2.9 } },
  {
    id: 'discokugel', site: 'spielhalle', parts: [], at: { x: 0, z: 2.35 }, stand: { x: -0.4, z: 0.75 },
    // Die Kamera soll nicht hineinfahren.
    solid: { minX: -0.3, maxX: 0.3, minY: 2.32, maxY: 3.16, minZ: 2.05, maxZ: 2.65 }
  }
];

/** Was es an diesem Ort zu kaufen gibt. In der Stadthalle nichts. */
export const decorAt = (site: string): Decor[] => DECOR.filter((decor) => (decor.site ?? 'kneipe') === site);

const KEY = 'deko:';
export const decorKey = (id: DecorId): string => KEY + id;
export const ownedDecor = (unlocked: readonly string[], site = 'kneipe'): Decor[] => decorAt(site).filter(({ id }) => unlocked.includes(decorKey(id)));

/** Gibt es für das Ende der Geschichte. */
export const TALE_GIFTS: readonly DecorId[] = ['gurkenglas', 'urkunde'];

/** Neben der Urkunde hängt, was vom Finale geblieben ist: Viktor Krons Krönchen oder das Siegel vom Kontor. */
export const KEEPSAKES = ['kroenchen', 'siegel'] as const;
export const withKeepsake = (decor: readonly Decor[], flags: ReadonlySet<string>): Decor[] =>
  decor.map((entry) => (entry.id === 'urkunde' ? { ...entry, parts: [...entry.parts, KEEPSAKES[flags.has('versoehnt') ? 0 : 1]] } : entry));

/** Was die Stammgäste nach ihrer Geschichte an die Pinnwand hängen. */
export const PINS: Record<SideId, 'foto' | 'zettel' | 'rezept' | 'gedicht' | 'kleeglas' | 'jaeckchen' | 'silbermarke'> = {
  heinz: 'foto', mia: 'zettel', kalle: 'rezept', bruno: 'gedicht', selma: 'kleeglas', rex: 'jaeckchen', lotte: 'silbermarke'
};
export const withPins = (decor: readonly Decor[], done: readonly SideId[]): Decor[] =>
  decor.map((entry) => (entry.id === 'pinnwand' ? { ...entry, parts: [...entry.parts, ...done.map((id) => `pin-${PINS[id]}`)] } : entry));

/** Was im Raum steht, aber nicht im Laden. */
export type Prop = Omit<Decor, 'id'> & Partial<Pick<Decor, 'id'>>;
const COUNTER = { at: { x: 0.3, z: 5.04 }, stand: { x: 0.35, z: 3.9 } };
const SHELF = { at: { x: 0, z: 6.4 }, stand: { x: 0.2, z: 3.6 } };
const BOARD_WALL = { at: { x: 0, z: 0 }, stand: { x: 0, z: 2.6 } };
/** Ab diesem Anteil steht das Glas in der zweiten und dritten Füllung da. Voll ist es erst am Schluss. */
const FILLINGS = [0.2, 0.55] as const;

/** Die Geschichte hinterlässt Spuren im Pfeil: Brief, Gurkenglas, Tassen, Scheck und am Ende die Ehrentafel. */
export const taleProps = (career: Pick<CareerState, 'tale'>, isSaved = taleOf(career).done.includes('krone')): Prop[] => {
  const { chapter, step, done } = taleOf(career);
  const isPast = (at: number): boolean => chapter !== 'runde' || step >= at;
  const filling = 1 + FILLINGS.filter((share) => jarOf(career) >= share * RANSOM).length;
  return [
    ...(!isSaved && isPast(1) ? [{ parts: ['brief'], ...SHELF }] : []),
    ...(!isSaved && isPast(3) ? [{ parts: [`glas-${filling}`], ...COUNTER }] : []),
    ...(done.includes('zelt') && flagsOf(career).has('slogan') ? [{ parts: ['tasse'], ...COUNTER }] : []),
    ...(done.includes('heim') ? [{ parts: ['scheck'], ...BOARD_WALL }] : []),
    ...((done as readonly string[]).includes('eintrag') ? [{ parts: ['ehrentafel'], ...BOARD_WALL }] : [])
  ];
};

/** Grundriss mit allem, was dazugekauft ist. */
export const withDecor = (plan: FloorPlan, decor: readonly Prop[]): FloorPlan => ({ ...plan, blocks: [...plan.blocks, ...decor.flatMap(({ block }) => (block ? [block] : []))] });
