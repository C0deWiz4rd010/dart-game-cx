import { sponsorsText } from '../../ui/texts/sponsors';
import type { VenueId } from './sites';

/**
 * Wer in der Spielwelt wirbt. Alle fünf Marken sind erfunden. Ein echter Sponsor ist später nur ein neuer Eintrag hier,
 * sein Bild in `public/assets/ui` und seine Zeilen in `sponsors.de.ts`.
 */
export const BRANDS = {
  post: { picture: 'werbepost', ground: '#f4dfb4', band: '#b5321f', ink: '#3a1a0c' },
  pudding: { picture: 'werbepudding', ground: '#fff2c4', band: '#1f7a3c', ink: '#143d22' },
  bett: { picture: 'werbebett', ground: '#cfe0f2', band: '#22427f', ink: '#14264a' },
  chips: { picture: 'werbechips', ground: '#ffd45e', band: '#c23a14', ink: '#4a1406' },
  schirm: { picture: 'werbeschirm', ground: '#e4ead9', band: '#14573d', ink: '#0f3325' }
} as const;
export type BrandId = keyof typeof BRANDS;
export const BRAND_IDS = Object.keys(BRANDS) as BrandId[];

/** Plakat hochkant, Bande als langer Streifen, Banner als Fahne. */
export type SignKind = 'plakat' | 'bande' | 'fahne';

export interface Sign {
  kind: SignKind;
  brand: BrandId;
  /** Mitte in Metern, Drehung um die Hochachse: 0 schaut zum Publikum, π zur Scheibe. */
  at: { x: number; y: number; z: number; turn: number };
  w: number;
  h: number;
}

const sign = (kind: SignKind, brand: BrandId, w: number, h: number, x: number, y: number, z: number, turn: number): Sign => ({ kind, brand, at: { x, y, z, turn }, w, h });

/** Seitenwand der Kneipe. Die Rahmen stehen in `room.py`, das Plakat liegt knapp davor. */
const PUB_X = 4.346;
/** Bilder in den Rahmen der Kneipe. Von der Theke aus sieht man beide Seiten nie zugleich. */
const PUB: readonly Sign[] = [
  sign('plakat', 'schirm', 0.5, 0.65, -PUB_X, 1.75, 3.9, Math.PI / 2),
  sign('plakat', 'bett', 0.5, 0.65, PUB_X, 1.75, 3.9, -Math.PI / 2)
];
/** Fünf Banden am Geländer vor den Rängen, dazwischen bleibt je ein Pfosten frei. */
const HALL: readonly Sign[] = (['chips', 'post', 'bett', 'pudding', 'schirm'] as const).map((brand, i) => sign('bande', brand, 2.3, 0.31, (i - 2) * 2.5, 0.235, 4.585, Math.PI));
/** Zwei Fahnen neben der Leinwand über dem Portal. */
const PALACE: readonly Sign[] = [sign('fahne', 'bett', 1.05, 2.1, -3.55, 4.35, 13.2, Math.PI), sign('fahne', 'pudding', 1.05, 2.1, 3.55, 4.35, 13.2, Math.PI)];

/** Wo welches Schild hängt. In Spielhalle, Hafen und Festzelt gibt es keine festen Schilder. */
export const SIGNS: Readonly<Partial<Record<VenueId, readonly Sign[]>>> = { kneipe: PUB, halle: HALL, palast: PALACE };

/** Überall, wo eine echte Scheibe hängt, steht etwas auf dem Filzring. */
export type RingSite = Exclude<VenueId, 'spielhalle'>;
export const hasRing = (site: VenueId): site is RingSite => site !== 'spielhalle';
/** Werbung gibt es nur im laufenden Turnier und auf dem Fest. Sonst hat das Haus das Wort. */
export const isSponsored = (site: RingSite, isCup: boolean): site is keyof typeof sponsorsText.ring => site === 'zelt' || (isCup && (site === 'halle' || site === 'palast'));

/** Laufendes Turnier und Blick auf die Scheibe: bestimmt, was auf dem Ring steht und wo. */
export interface Occasion {
  /** Startwert des Turniers, sonst je Match ein anderer. */
  seed: number;
  round: number;
  isCup: boolean;
  /** Breiter Bildschirm: Oben liegt die Leiste über dem Ring, dafür sieht man die Seiten. */
  wide: boolean;
  /** Wirft mit links. Dann verdeckt die Hand die andere Seite. */
  left: boolean;
}

export interface RingText {
  top: string;
  below: string;
  left: string;
  right: string;
}

/** Was wo auf dem Ring steht. Der lange Satz kommt dorthin, wo ihn weder Leiste noch Hand verdecken. */
export const ringText = (site: RingSite, { seed, round, isCup, wide, left }: Occasion): RingText => {
  const pick = <T,>(list: readonly T[], i: number): T => list[Math.abs(Math.trunc(i)) % list.length];
  let line: string;
  let below: string;
  let sides: readonly string[];
  let spare: string;
  if (isSponsored(site, isCup)) {
    const [main, second, third] = ringBrands(seed).map((id) => sponsorsText.brands[id].name);
    const lines = sponsorsText.ring[site];
    line = site !== 'zelt' ? lines[Math.min(Math.max(round, 0), lines.length - 1)] : pick(lines, seed);
    below = main;
    sides = [second, third];
    spare = second;
  } else {
    const house = sponsorsText.house[site as keyof typeof sponsorsText.house];
    line = pick(house.lines, seed);
    below = spare = house.name;
    sides = house.sides;
  }
  line = line.toUpperCase();
  if (!wide) return { top: line, below, left: sides[0], right: sides[1] };
  return left ? { top: spare, below, left: sides[0], right: line } : { top: spare, below, left: line, right: sides[1] };
};

/** Der Hauptsponsor gilt für das ganze Turnier. */
export const mainBrand = (seed: number): BrandId => BRAND_IDS[Math.abs(Math.trunc(seed)) % BRAND_IDS.length];
/** Unten, links und rechts auf dem Ring: der Hauptsponsor und die beiden nach ihm. */
export const ringBrands = (seed: number): readonly [BrandId, BrandId, BrandId] => {
  const first = BRAND_IDS.indexOf(mainBrand(seed));
  const nth = (i: number): BrandId => BRAND_IDS[(first + i) % BRAND_IDS.length];
  return [nth(0), nth(1), nth(2)];
};
