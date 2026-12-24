import type { QualitySetting } from '../save/schema';

const LIMIT = { low: 1.25, medium: 1.5, high: 2 } as const;

/** „Automatisch“ beginnt auf Touchgeräten mittel, sonst hoch. */
export const resolveQuality = (setting: QualitySetting): keyof typeof LIMIT =>
  setting !== 'auto' ? setting : window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';

export const getPixelRatio = (setting: QualitySetting): number => Math.min(window.devicePixelRatio || 1, LIMIT[resolveQuality(setting)]);
