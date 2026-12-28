import type { QualitySetting } from '../save/schema';
import type { Tier } from './QualityGovernor';

const LIMIT = { low: 1.25, medium: 1.5, high: 2 } as const;

/** Was „Automatisch“ gerade bedeutet, sobald gemessen wurde. */
let measured: Tier | null = null;

/** Auch die niedrigste Stufe war noch zu langsam. */
let tight = false;

export const setMeasuredTier = (tier: Tier, isTight = false): void => {
  measured = tier;
  tight = isTight;
};

/** Zuletzt gewählte Einstellung, für Bühnen, die den Spielstand nicht kennen. */
let chosen: QualitySetting = 'auto';

export const setChosenQuality = (setting: QualitySetting): void => {
  chosen = setting;
};

/** „Automatisch“ beginnt auf Touchgeräten mittel, sonst hoch. */
export const startTier = (): Tier => (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high');

export const resolveQuality = (setting: QualitySetting): Tier => (setting === 'auto' ? (measured ?? startTier()) : setting);

export const getPixelRatio = (setting: QualitySetting = chosen): number => {
  const tier = resolveQuality(setting);
  return Math.min(window.devicePixelRatio || 1, tier === 'low' && setting === 'auto' && tight ? 1 : LIMIT[tier]);
};

/** So groß werden Bilder für Räume und Figuren geladen. Halbe Kanten sind ein Viertel des Speichers. */
export const mapScale = (): number => (resolveQuality(chosen) === 'low' ? 0.5 : 1);
/** Für alles hinter den Fensterscheiben genügt auf dem Handy etwas weniger. */
export const farScale = (): number => ({ low: 0.5, medium: 0.75, high: 1 })[resolveQuality(chosen)];
