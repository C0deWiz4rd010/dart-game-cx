const query = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Die Einstellung im Spiel gilt zusätzlich zur Einstellung des Geräts. */
export const prefersReducedMotion = (setting: boolean): boolean => setting || query.matches;

export const onMotionChange = (listener: () => void): void => query.addEventListener('change', listener);

/** Schaltet CSS-Bewegungen über [data-motion='reduced'] ab. */
export const applyMotion = (reduced: boolean): void => {
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
};
