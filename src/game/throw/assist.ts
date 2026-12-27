export type AssistId = 'locker' | 'normal' | 'profi' | 'ruhig';

export interface Assist {
  /** Faktor auf das folgenlose Zeitfenster. */
  window: number;
  /** Faktor auf die Wirkung eines Zeitfehlers. */
  timing: number;
  sway: number;
  bounce: boolean;
  showRing: boolean;
  /** Faktor auf die Münzen für einen Sieg. */
  coins: number;
}

/** Hilfen gelten nur für Menschen, nie für die KI. */
export const ASSISTS: Record<AssistId, Assist> = {
  locker: { window: 2, timing: 0.5, sway: 0.6, bounce: false, showRing: true, coins: 1 },
  normal: { window: 1, timing: 1, sway: 1, bounce: true, showRing: true, coins: 1.15 },
  profi: { window: 0.7, timing: 1.15, sway: 1.2, bounce: true, showRing: true, coins: 1.3 },
  ruhig: { window: 1, timing: 0, sway: 0.75, bounce: false, showRing: false, coins: 1 }
};

export const ASSIST_IDS = Object.keys(ASSISTS) as AssistId[];
