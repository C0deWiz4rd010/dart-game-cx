/** Mehr Weg oder Zeit als das ist kein Tipp mehr. */
const TAP_PX = 8;
const TAP_MS = 400;
/** Halbe Mindestgröße einer Zielfläche in Bildpunkten. */
const MIN_HIT_PX = 22;

export interface Pixel {
  x: number;
  y: number;
}

/** Trennt Tippen und Ziehen. Ein zweiter Finger bricht beides ab, bis alle wieder weg sind. */
export class TapGesture {
  private readonly down = new Set<number>();
  private from: (Pixel & { id: number; t: number }) | null = null;
  private last: Pixel | null = null;

  get isDragging(): boolean {
    return this.last !== null;
  }

  press(id: number, at: Pixel, t: number): void {
    this.down.add(id);
    this.last = null;
    this.from = this.down.size === 1 ? { ...at, id, t } : null;
  }

  /** Liefert, um wie viel seit dem letzten Mal gezogen wurde. */
  move(id: number, at: Pixel): Pixel | null {
    const { from } = this;
    if (!from || from.id !== id) return null;
    if (!this.last) {
      if (Math.hypot(at.x - from.x, at.y - from.y) <= TAP_PX) return null;
      // Ab hier zählt der Weg, sonst spränge der Blick um die ersten acht Punkte.
      this.last = { ...at };
      return null;
    }
    const by = { x: at.x - this.last.x, y: at.y - this.last.y };
    this.last = { ...at };
    return by;
  }

  /** Liefert die Stelle, wenn es ein Tipp war. */
  lift(id: number, at: Pixel, t: number): Pixel | null {
    const { from, last } = this;
    this.down.delete(id);
    if (!from || from.id !== id) return null;
    this.from = this.last = null;
    return !last && t - from.t <= TAP_MS && Math.hypot(at.x - from.x, at.y - from.y) <= TAP_PX ? { x: from.x, y: from.y } : null;
  }

  cancel(): void {
    this.down.clear();
    this.from = this.last = null;
  }
}

export interface Target<Id> extends Pixel {
  id: Id;
  /** Größe im Bild, von der Mitte aus. */
  r: number;
  /** Entfernung zur Kamera. Bei Gleichstand gewinnt das Nähere. */
  far: number;
}

/** Das getroffene Ziel. Kleine Ziele sind trotzdem groß genug für einen Finger. */
export const pickTarget = <Id>(targets: readonly Target<Id>[], at: Pixel): Id | null => {
  const hit = targets
    .map((target) => ({ target, share: Math.hypot(target.x - at.x, target.y - at.y) / Math.max(target.r, MIN_HIT_PX) }))
    .filter(({ share }) => share <= 1)
    .sort((a, b) => a.share - b.share || a.target.far - b.target.far);
  return hit[0]?.target.id ?? null;
};
