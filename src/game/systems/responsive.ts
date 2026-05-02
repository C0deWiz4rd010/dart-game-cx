import type { Quality } from '../state/types';

export const getPixelRatio = (quality: Quality): number => {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (quality === 'low') {
    return Math.min(dpr, 1.2);
  }
  if (quality === 'medium') {
    return Math.min(dpr, 1.6);
  }
  return dpr;
};
