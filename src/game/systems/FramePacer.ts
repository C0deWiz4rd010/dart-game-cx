/** Mindestabstand zweier Bilder in ms. */
export const GAP = {
  /** Beim Zielen und im Flug zählt jedes Bild, das der Bildschirm zeigen kann. */
  full: 0,
  /** Sonst genügen 60 Bilder. Bei 90 Hz und 100 Hz bleiben es alle, jedes dritte wegzulassen würde ruckeln. */
  smooth: 9.5,
  /** Hinter Menüs bewegt sich nur wenig. */
  menu: 30,
  /** Nichts bewegt sich, nur Änderungen sollen ankommen. */
  still: 190,
  /** Ganz verdeckt. */
  none: Infinity
} as const;

export type Pace = keyof typeof GAP;

/** Entscheidet je Bild, ob gezeichnet wird. Uhr und Eingabe laufen davon unabhängig weiter. */
export class FramePacer {
  private last = -Infinity;
  private pace: Pace = 'full';

  /** Zeit seit dem letzten gezeichneten Bild. */
  sinceMs = 0;

  due(now: number, pace: Pace): boolean {
    // Beim Wechsel sofort, sonst stünde das alte Bild noch eine Weile.
    const changed = pace !== this.pace && pace !== 'none';
    this.pace = pace;
    if (!changed && now - this.last < GAP[pace]) return false;
    this.sinceMs = now - this.last;
    this.last = now;
    return true;
  }
}
