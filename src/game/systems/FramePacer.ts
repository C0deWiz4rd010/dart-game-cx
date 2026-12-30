/** Mindestabstand zweier Bilder in ms. */
export const GAP = {
  /** Beim Zielen und im Flug zählt jedes Bild, das der Bildschirm zeigen kann. */
  full: 0,
  /** Beim Gehen jedes Bild, solange das Gerät mitkommt. Sonst wie `smooth`, denn gleichmäßig 60 wirken ruhiger als mal 120 und mal 60. */
  lively: 0,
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

/** So viele Bilder braucht ein Urteil, und so viele davon dürfen zu spät kommen. */
const JUDGE = { frames: 120, late: 0.08, by: 1.5 };
/** Bis zu diesem Abstand gilt ein Bildschirm als schnell, etwa ab 85 Hz. */
const FAST_MS = 12;

/** Entscheidet je Bild, ob gezeichnet wird. Uhr und Eingabe laufen davon unabhängig weiter. */
export class FramePacer {
  private last = -Infinity;
  private pace: Pace = 'full';
  /** Abstände beim Gehen, solange noch jedes Bild gezeichnet wird. */
  private gaps: number[] = [];
  /** Das Gerät schafft nicht jedes Bild. Das bleibt so, sonst wechselte der Takt ständig. */
  isTired = false;

  /** Zeit seit dem letzten gezeichneten Bild. */
  sinceMs = 0;

  due(now: number, pace: Pace): boolean {
    // Beim Wechsel sofort, sonst stünde das alte Bild noch eine Weile.
    const changed = pace !== this.pace && pace !== 'none';
    this.pace = pace;
    if (!changed && now - this.last < GAP[pace === 'lively' && this.isTired ? 'smooth' : pace]) return false;
    this.sinceMs = now - this.last;
    this.last = now;
    if (pace === 'lively' && !changed && !this.isTired) this.judge(this.sinceMs);
    return true;
  }

  private judge(ms: number): void {
    // Lange Pausen sind Ladezeiten oder ein verdeckter Tab.
    if (ms > 250) return;
    this.gaps.push(ms);
    if (this.gaps.length < JUDGE.frames) return;
    const usual = [...this.gaps].sort((a, b) => a - b)[Math.floor(JUDGE.frames / 4)];
    const late = this.gaps.filter((gap) => gap > usual * JUDGE.by).length / JUDGE.frames;
    this.isTired = usual < FAST_MS && late > JUDGE.late;
    this.gaps = [];
  }
}
