export type Tier = 'low' | 'medium' | 'high';

const ORDER: readonly Tier[] = ['low', 'medium', 'high'];
/** So viele Bilder braucht ein Urteil, etwa anderthalb Sekunden. */
const FRAMES_NEEDED = 90;
/** Längere Abstände sind Pausen, Ladezeiten oder ein verdeckter Tab. */
const GAP_MS = 250;
/** Unter etwa 42 Bildern je Sekunde ist es zu langsam, ab etwa 55 gut. */
const SLOW_MS = 24;
const GOOD_MS = 18.2;
/** Ab hier fällt ein einzelnes Bild als Ruckler auf. Ist es jedes siebte, hilft auch ein guter Mittelwert nichts. */
const HITCH_MS = 30;
const HITCH_SHARE = 0.15;
/** So viele gute Züge, bis die höhere Stufe noch eine zweite und letzte Chance bekommt. */
const GOOD_TURNS = 8;

/**
 * Wählt bei „Automatisch“ die Stufe nach der gemessenen Bildzeit. Gewechselt wird nur zwischen zwei Zügen, nie beim Zielen.
 * Über die Anfangsstufe geht es nie hinaus, und nach dem zweiten Rückschritt bleibt es dabei. So pendelt nichts.
 * Bringt eine niedrigere Stufe gar nichts, bremst etwas anderes, etwa der Stromsparmodus mit festen 30 Bildern. Dann kommt das bessere Bild zurück.
 */
export class QualityGovernor {
  private times: number[] = [];
  private goodTurns = 0;
  private retried = false;
  private capped = false;
  /** Selbst die niedrigste Stufe ruckelt. Dann bleibt nur noch, weniger Bildpunkte zu zeichnen. */
  tight = false;
  /** Bildzeit vor dem letzten Rückschritt. */
  private before = 0;

  constructor(
    private current: Tier,
    private readonly top: Tier = current
  ) {}

  get tier(): Tier {
    return this.current;
  }

  frame(dtMs: number, visible: boolean): void {
    if (!visible || dtMs <= 0 || dtMs > GAP_MS) return;
    this.times.push(dtMs);
    if (this.times.length > FRAMES_NEEDED * 4) this.times.shift();
  }

  /** Beim Wechsel des Zugs fragen. Liefert die neue Stufe oder `null`. */
  decide(): Tier | null {
    if (this.capped || this.times.length < FRAMES_NEEDED) return null;
    const sorted = [...this.times].sort((a, b) => a - b);
    const hitches = sorted.filter((ms) => ms > HITCH_MS).length / sorted.length;
    // Drei Viertel aller Bilder sind mindestens so schnell. Einzelne Ruckler zählen damit nicht, ständige schon.
    const quarter = sorted[Math.floor(sorted.length * 0.75)];
    const typical = hitches > HITCH_SHARE ? Math.max(quarter, HITCH_MS) : quarter;
    this.times = [];
    const at = ORDER.indexOf(this.current);
    if (typical > SLOW_MS) {
      this.goodTurns = 0;
      if (this.before > 0 && typical > this.before * 0.92) {
        this.capped = true;
        return (this.current = ORDER[at + 1]);
      }
      this.before = at > 0 ? typical : 0;
      if (at === 0) this.tight = true;
      return at > 0 ? (this.current = ORDER[at - 1]) : null;
    }
    this.before = 0;
    this.goodTurns = typical <= GOOD_MS ? this.goodTurns + 1 : 0;
    if (this.goodTurns < GOOD_TURNS || this.retried || this.current === this.top) return null;
    this.goodTurns = 0;
    this.retried = true;
    return (this.current = ORDER[at + 1]);
  }
}
