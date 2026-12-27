import { GUEST_RIVALS, TOUR_RIVALS, rivalById } from '../ai/roster';
import type { FigureSpec } from '../characters/types';
import { x01Format } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import type { CareerState } from '../save/schema';

export type TierId = CareerState['tier'];
export type Palette = FigureSpec['palette'];

export const TIER_IDS: readonly TierId[] = ['kneipe', 'verein', 'stadt'];

export interface Tier {
  /** Wer hier neu dazukommt. Sind alle einmal geschlagen, geht es eine Stufe weiter. */
  rivals: readonly string[];
  /** Gilt auf dieser Stufe auch für Revanchen mit früheren Gegnern. */
  format: MatchFormat;
  /** Wer ein eigenes Format spielt. */
  own?: Readonly<Record<string, MatchFormat>>;
}

export const TIERS: Record<TierId, Tier> = {
  kneipe: { rivals: ['heinz', 'mia', 'kalle'], format: x01Format(301, 'single', 1) },
  // Das Doppel am Ende ist neu genug, zwei Legs verlangt erst Dr. Frost.
  verein: { rivals: ['bruno', 'selma'], format: x01Format(301, 'double', 1), own: { selma: x01Format(301, 'double', 2) } },
  // Rex spielt nur im Turnier.
  stadt: { rivals: [], format: x01Format(501, 'double', 2) }
};

interface OpponentSpec {
  id: string;
  name: string;
  /** Figur, Eigenheiten und Wurfstil kommen von diesem Gegner aus `ai/roster.ts`. */
  baseId: string;
  strength: number;
  /** Dart-Set aus `darts/catalogue.ts`. */
  dart: string;
  /** Farben je Auftritt, nach jedem Sieg des Spielers die nächsten. Leer = Farben der Figur. */
  outfits: readonly Palette[];
  /** So viel stärker wird er höchstens. */
  maxGrowth?: number;
}

const rival = (id: string, outfits: readonly Palette[], maxGrowth?: number): OpponentSpec => {
  const { name, strength, dart } = rivalById(id);
  return { id, name, baseId: id, strength, dart, outfits: [{}, ...outfits], maxGrowth };
};

const OPPONENTS: readonly OpponentSpec[] = [
  rival('heinz', [{ vest: '#7a3b34', trim: '#552621' }, { vest: '#35557a', trim: '#233a55' }]),
  rival('mia', [{ shirt: '#e0527d', trim: '#2c3e63' }, { shirt: '#3fa66b', trim: '#f0b429' }]),
  rival('kalle', [{ vest: '#2f5a3c', accent: '#8a2f2f' }, { vest: '#2c4468', accent: '#d2a550' }]),
  rival('bruno', [{ shirt: '#7d2424', trim: '#e8e2d4' }, { shirt: '#24506b', trim: '#d2a550' }]),
  rival('selma', [{ shirt: '#6b2f52', accent: '#2ac7b8' }, { shirt: '#23483a', accent: '#d2a550' }]),
  rival('rex', [{ vest: '#8f1f3d', trim: '#1f1a1c' }, { vest: '#2b4fa3', trim: '#f4efe4' }], 10),
  rival('paul', [{ vest: '#8a6a2f', trim: '#5e4820', accent: '#35557a' }]),
  rival('jule', [{ shirt: '#d9483b', trim: '#f4efe4', accent: '#35557a' }]),
  rival('uwe', [{ shirt: '#3d7a4c', trousers: '#4a3a2c' }]),
  rival('joerg', [{ trousers: '#3a5580', shirt: '#d9a441' }]),
  rival('gerda', [{ vest: '#3b6a8a', accent: '#b8433a' }]),
  rival('ronny', [{ shirt: '#33343c', trim: '#c98a3a', trousers: '#5b2f38' }]),
  rival('willi', [{ vest: '#8a3230', trim: '#3f6a45', accent: '#5a4630' }]),
  rival('pia', [{ shirt: '#5a54c9', hair: '#f08a3c', accent: '#f4d23c' }]),
  rival('enno', [{ vest: '#c8502c', accent: '#2f5a7d' }]),
  rival('violetta', [{ vest: '#8c1f3d', trim: '#e6e0cf', accent: '#5b2a78' }]),
  rival('buchhalter', [{ vest: '#5a4a3c', trousers: '#4a3d32', trim: '#8a2f2f', accent: '#a8792f' }]),
  rival('kron', [{ vest: '#5a1226', trim: '#1f1f29' }], 10)
];

/** Gäste, die zuerst nur beim Turnier mitspielen. */
export const CUP_GUESTS: readonly string[] = GUEST_RIVALS.map(({ id }) => id);
/** Leute von auswärts. */
export const TOUR: readonly string[] = TOUR_RIVALS.map(({ id }) => id);

const GROWTH_PER_WIN = 4;
const MAX_GROWTH = 20;

export interface Opponent {
  id: string;
  name: string;
  baseId: string;
  /** Schnitt, mit dem er heute antritt. */
  strength: number;
  /** So viel stärker als beim ersten Treffen, im Turnier als beim ersten Pokal. Wird vor dem Match angezeigt. */
  growth: number;
  /** Farben, die von denen der Figur abweichen. */
  palette: Palette;
  dart: string;
  /** Dateiname in `assets/portraits`. */
  portrait: string;
}

export const isOpponent = (id: string): boolean => OPPONENTS.some((entry) => entry.id === id);

/** Gegner, wie er nach so vielen Niederlagen gegen den Spieler wiederkommt. */
export const opponentAt = (id: string, timesBeaten: number): Opponent => {
  const spec = OPPONENTS.find((entry) => entry.id === id);
  if (!spec) throw new Error(`Unbekannter Gegner: ${id}`);
  const growth = Math.min(timesBeaten * GROWTH_PER_WIN, spec.maxGrowth ?? MAX_GROWTH);
  const outfit = timesBeaten % spec.outfits.length;
  return {
    id,
    name: spec.name,
    baseId: spec.baseId,
    strength: spec.strength + growth,
    growth,
    palette: spec.outfits[outfit],
    dart: spec.dart,
    portrait: outfit === 0 ? id : `${id}-${outfit}`
  };
};

/** Im Turnier wachsen alle mit den Pokalen des Spielers, nicht mit seinen Revanchen. Üben macht das Turnier nie schwerer. */
const CUP_GROWTH = { perCup: 3, most: 12 } as const;
/** Der Titelverteidiger beginnt knapp über Dr. Frost und erreicht nach fünf Pokalen seine volle Stärke. */
const REX_IN_CUP = { first: 59, perCup: 6, most: 26 } as const;

/** Derselbe Gegner im Turnier. Farben wechseln weiter mit jedem Sieg gegen ihn. */
export const cupOpponentAt = (id: string, timesBeaten: number, cups: number): Opponent => {
  const isRex = id === 'rex';
  const { perCup, most } = isRex ? REX_IN_CUP : CUP_GROWTH;
  const growth = Math.min(cups * perCup, most);
  return { ...opponentAt(id, timesBeaten), growth, strength: (isRex ? REX_IN_CUP.first : opponentAt(id, 0).strength) + growth };
};

/** Im Palast treten alle mit ihrer vollen Stärke an, nur Rex und Kron wachsen erst mit den Kronen des Spielers dahin. */
const CROWN_GROWTH = { perCup: 3, most: 9 } as const;
const CROWN_FIRST: Readonly<Record<string, number>> = { rex: 66, kron: 70 };
const STARS = { perCup: 5, most: 15 } as const;

/** Derselbe Gegner in der Kronenmeisterschaft. */
export const crownOpponentAt = (id: string, timesBeaten: number, crowns: number): Opponent => {
  const { perCup, most } = id in CROWN_FIRST ? STARS : CROWN_GROWTH;
  const growth = Math.min(crowns * perCup, most);
  return { ...opponentAt(id, timesBeaten), growth, strength: (CROWN_FIRST[id] ?? opponentAt(id, 0).strength) + growth };
};

/** Wer denselben Gegner immer wieder schlägt, bekommt weniger: dreimal voll, dreimal zwei Drittel, danach ein Drittel. */
export const wornFactor = (wins: number): number => (wins < 3 ? 1 : wins < 6 ? 2 / 3 : 1 / 3);

export const cupOpponentOf = (career: CareerState, id: string): Opponent =>
  career.cup?.kind === 'krone' ? crownOpponentAt(id, career.beaten[id] ?? 0, career.crownsWon ?? 0) : cupOpponentAt(id, career.beaten[id] ?? 0, career.cupsWon);

/** Format eines Leitermatches gegen diesen Gegner. */
export const ladderFormat = (career: CareerState, id: string): MatchFormat => TIERS[career.tier].own?.[id] ?? TIERS[career.tier].format;

export const opponentOf = (career: CareerState, id: string): Opponent => opponentAt(id, career.beaten[id] ?? 0);

export const tierReached = (career: CareerState, tier: TierId): boolean => TIER_IDS.indexOf(career.tier) >= TIER_IDS.indexOf(tier);

/** Alle Gegner bis zur aktuellen Stufe, frühere also zur Revanche. */
export const ladderRivals = (career: CareerState): string[] =>
  TIER_IDS.filter((tier) => tierReached(career, tier)).flatMap((tier) => TIERS[tier].rivals);

/** Schon geschlagene Gegner einer Stufe. */
export const tierProgress = (career: CareerState, tier: TierId): { beaten: number; all: number } => {
  const { rivals } = TIERS[tier];
  return { beaten: rivals.filter((id) => (career.beaten[id] ?? 0) > 0).length, all: rivals.length };
};

/** Stufe, die mit den bisherigen Siegen erreicht ist. Sinkt nie. */
export const tierAfter = (career: CareerState): TierId => {
  const next = TIER_IDS[TIER_IDS.indexOf(career.tier) + 1];
  return next && TIERS[career.tier].rivals.every((id) => (career.beaten[id] ?? 0) > 0) ? next : career.tier;
};
