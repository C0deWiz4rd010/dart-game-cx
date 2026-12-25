import type { QualitySetting } from '../save/schema';
import type { Tier } from './QualityGovernor';

const LIMIT = { low: 1.25, medium: 1.5, high: 2 } as const;

/** Was „Automatisch“ gerade bedeutet, sobald gemessen wurde. */
let measured: Tier | null = null;

export const setMeasuredTier = (tier: Tier): void => {
  measured = tier;
};

/** „Automatisch“ beginnt auf Touchgeräten mittel, sonst hoch. */
export const startTier = (): Tier => (window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high');

export const resolveQuality = (setting: QualitySetting): Tier => (setting === 'auto' ? (measured ?? startTier()) : setting);

export const getPixelRatio = (setting: QualitySetting): number => Math.min(window.devicePixelRatio || 1, LIMIT[resolveQuality(setting)]);
