export const vibrate = (enabled: boolean, pattern: number | number[]): void => {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) {
    return;
  }

  navigator.vibrate(pattern);
};
