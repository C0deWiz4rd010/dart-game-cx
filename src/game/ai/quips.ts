import { createRng, hashInts } from '../rules/rng';
import type { VisitResult } from '../flow/turnShow';

/** Anlässe, zu denen ein Gegner etwas sagt. `you…` meint die Aufnahme des Spielers. */
export const OCCASIONS = ['greet', 'good', 'bad', 'bust', 'chance', 'youGood', 'youBad', 'youBust', 'win', 'lose', 'nerves'] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** Dazu sagt er immer etwas, sonst nur gelegentlich. */
const ALWAYS: readonly Occasion[] = ['greet', 'win', 'lose'];
const CHANCE = 0.4;
/** So viele Aufnahmen bleibt er danach mindestens still. */
const QUIET_VISITS = 3;

/** Anlass nach einer Aufnahme, `null` für alles Gewöhnliche. */
export const occasionOf = ({ score, bust }: VisitResult, own: boolean): Occasion | null => {
  if (bust) return own ? 'bust' : 'youBust';
  if (score >= 100) return own ? 'good' : 'youGood';
  if (score < 20) return own ? 'bad' : 'youBad';
  return null;
};

/** Wählt aus, wann welcher Spruch kommt. Gleicher Match-Seed, gleiche Sprüche. Kein Spruch fällt in einem Match zweimal. */
export class QuipPicker {
  private readonly said = new Set<string>();
  private last = -Infinity;

  constructor(private readonly seed: number) {}

  /** Nummer des Spruchs aus `count` Möglichkeiten oder `null`, wenn er still bleibt. */
  pick(occasion: Occasion, visit: number, count: number): number | null {
    const always = ALWAYS.includes(occasion);
    const rng = createRng(hashInts(this.seed, visit, OCCASIONS.indexOf(occasion), 0x71));
    if (!always && (visit - this.last < QUIET_VISITS || rng.next() >= CHANCE)) return null;
    const fresh = Array.from({ length: count }, (_, i) => i).filter((i) => !this.said.has(`${occasion}:${i}`));
    if (fresh.length === 0) return null;
    const choice = fresh[Math.floor(rng.next() * fresh.length)];
    this.said.add(`${occasion}:${choice}`);
    // Die Begrüßung zählt nicht als Unterbrechung.
    if (occasion !== 'greet') this.last = visit;
    return choice;
  }
}

/** Lesezeit einer Sprechblase. */
export const quipMs = (text: string): number => Math.min(1300 + text.length * 45, 3600);
