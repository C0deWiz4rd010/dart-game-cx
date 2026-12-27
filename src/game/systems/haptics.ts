export type HapticId = 'land' | 'strong' | 'wire' | 'bust' | 'oneEighty' | 'win';

/** Millisekunden, abwechselnd Vibration und Pause. */
export const HAPTICS: Record<HapticId, number | number[]> = {
  land: 18,
  strong: [12, 18, 18],
  wire: [6, 24, 10],
  bust: [40, 50, 70],
  oneEighty: [20, 40, 20, 40, 60],
  win: [30, 50, 30, 50, 120]
};

/** iPhones können es im Browser nicht. */
export const canVibrate = (): boolean => typeof navigator !== 'undefined' && 'vibrate' in navigator;

export const vibrate = (enabled: boolean, pattern: number | number[]): void => {
  if (!enabled || !canVibrate()) {
    return;
  }

  navigator.vibrate(pattern);
};

/** Beim Einschlag auslösen, nicht beim Loslassen. iOS Safari kennt keine Vibration. */
export const buzz = (id: HapticId, enabled: boolean): void => vibrate(enabled, HAPTICS[id]);
