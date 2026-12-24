import type { MotionSetting } from '../../game/save/schema';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export const prefersReducedMotion = (setting: MotionSetting): boolean => (setting === 'system' ? query.matches : setting === 'on');

export const onMotionChange = (listener: () => void): void => query.addEventListener('change', listener);

/** Schaltet CSS-Bewegungen über [data-motion='reduced'] ab. */
export const applyMotion = (reduced: boolean): void => {
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
};
