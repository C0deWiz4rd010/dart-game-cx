import type { Field, FieldId } from '../rules/board';
import type { AssistId } from '../throw/assist';

export const STYLE_IDS = ['ruhepol', 'showman', 'kracher', 'rechner'] as const;
export type StyleId = (typeof STYLE_IDS)[number];

/** Ab dieser Spielerstufe wählt man bei Lotte einen Stil. */
export const STYLE_LEVEL = 5;

export const FULL_CHARGE = 100;

/** Ladung des Kniffs. Liegt im Stand des Matches, Fortsetzen füllt sie also nicht auf. */
export interface Spark {
  charge: number;
  /** Der nächste Dart nutzt den Kniff. */
  armed: boolean;
}

/** Ein halber Kniff zum Anfang, sonst käme der erste in kurzen Legs erst am Ende. */
export const newSpark = (): Spark => ({ charge: FULL_CHARGE / 2, armed: false });

/** Jeder eigene Dart lädt ein wenig, ein passender deutlich mehr. Ergibt für jede Spielstärke rund zwei Kniffe je Leg 501. */
const CHARGE: Record<StyleId, { dart: number; bonus: number }> = {
  ruhepol: { dart: 5, bonus: 7 },
  showman: { dart: 4, bonus: 12 },
  kracher: { dart: 5, bonus: 5 },
  rechner: { dart: 5, bonus: 12 }
};

/** Ruhiger als so viele Millimeter gilt als ruhig gehalten. */
export const CALM_MM = 6;

/** Faktoren auf genau einen Dart. */
export interface Boost {
  sway: number;
  residual: number;
  window: number;
  speed: number;
}
const NO_BOOST: Boost = { sway: 1, residual: 1, window: 1, speed: 1 };

/** Auf „Ruhig“ zählt kein Zeitfenster, dort hilft Vollgas über die Hand. */
export const boostOf = (style: StyleId, assist: AssistId): Boost => {
  switch (style) {
    case 'ruhepol':
      return { ...NO_BOOST, sway: 0.5 };
    case 'showman':
      return { ...NO_BOOST, sway: 0.75, residual: 0.75 };
    case 'kracher':
      return assist === 'ruhig' ? { ...NO_BOOST, sway: 0.5, residual: 1.15, speed: 1.25 } : { sway: 0.85, residual: 1.15, window: 2, speed: 1.25 };
    case 'rechner':
      return { ...NO_BOOST, residual: 0.6, sway: 0.85 };
  }
};

export const withBoost = <T extends { sway: number; residual: number; window: number }>(tweak: T, boost: Boost | null): T & { speed?: number } =>
  boost ? { ...tweak, sway: tweak.sway * boost.sway, residual: tweak.residual * boost.residual, window: tweak.window * boost.window, speed: boost.speed } : tweak;

/** Ansagen kann man nur, was schwer ist. */
const isBold = ({ ring }: Field): boolean => ring === 'triple' || ring === 'double' || ring === 'bull' || ring === 'outerBull';

/** `plan` ist das vorgeschlagene Feld, falls es gerade eines gibt. */
export const fitsStyle = (style: StyleId, aimed: Field, plan: FieldId | null): boolean => (style === 'showman' ? isBold(aimed) : style === 'rechner' ? plan === null || plan === aimed.id : true);

export interface SparkDart {
  aimed: Field;
  /** `null` bei Abprallern und neben der Scheibe. */
  hit: Field | null;
  plan: FieldId | null;
  /** Vom Schwanken übrig, in Millimetern. */
  leftMm: number;
  /** Im Zeitfenster losgelassen. `null`, wenn Zeit bei dieser Hilfe nicht zählt. */
  onTime: boolean | null;
}

const bonusShare = (style: StyleId, { aimed, hit, leftMm, onTime }: SparkDart): number => {
  switch (style) {
    case 'ruhepol':
      return leftMm <= CALM_MM ? 1 : 0;
    case 'showman':
      return hit && isBold(hit) ? 1 : 0;
    case 'kracher':
      return onTime === null ? 0.7 : onTime ? 1 : 0;
    case 'rechner':
      return hit?.id === aimed.id ? 1 : 0;
  }
};

/** War der Dart ein Kniff, und hat er sein Feld getroffen? */
export const sparkUsed = (style: StyleId, spark: Spark, dart: SparkDart): 'hit' | 'miss' | null =>
  !spark.armed || !fitsStyle(style, dart.aimed, dart.plan) ? null : dart.hit?.id === dart.aimed.id ? 'hit' : 'miss';

/** Ladung nach einem eigenen Dart. Eine getroffene Ansage lädt den Showman sofort wieder voll. */
export const sparkAfter = (style: StyleId, spark: Spark, dart: SparkDart): Spark => {
  const used = sparkUsed(style, spark, dart);
  if (used) return { charge: style === 'showman' && used === 'hit' ? FULL_CHARGE : 0, armed: false };
  const { dart: base, bonus } = CHARGE[style];
  return { ...spark, charge: Math.min(FULL_CHARGE, spark.charge + base + bonus * bonusShare(style, dart)) };
};

export const toggleSpark = (spark: Spark): Spark => (spark.charge >= FULL_CHARGE ? { ...spark, armed: !spark.armed } : spark);

export const isSpark = (value: unknown): value is Spark => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof Spark, unknown>>;
  return typeof raw.charge === 'number' && raw.charge >= 0 && raw.charge <= FULL_CHARGE && typeof raw.armed === 'boolean';
};
