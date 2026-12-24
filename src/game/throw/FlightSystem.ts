import type { FlightPath } from './flightPath';

export interface Flight<T> {
  readonly id: number;
  readonly path: FlightPath;
  readonly startMs: number;
  readonly payload: T;
}

export interface FlightEvents<T> {
  land(flight: Flight<T>, landedMs: number): void;
  cancel?(flight: Flight<T>, reason: string): void;
}

/**
 * Verwaltet fliegende Darts. Das Ergebnis steht beim Abwurf fest und reist als Nutzlast mit.
 * Jeder Flug endet in genau einem `land` oder `cancel`.
 */
export class FlightSystem<T> {
  private flights: Flight<T>[] = [];
  private nextId = 1;

  constructor(private readonly events: FlightEvents<T>) {}

  get active(): readonly Flight<T>[] {
    return this.flights;
  }

  launch(path: FlightPath, payload: T, nowMs: number): Flight<T> {
    const flight: Flight<T> = { id: this.nextId, path, startMs: nowMs, payload };
    this.nextId += 1;
    this.flights = [...this.flights, flight];
    return flight;
  }

  step(nowMs: number): void {
    const landing = (flight: Flight<T>): number => flight.startMs + flight.path.startDelayMs + flight.path.durationMs;
    const due = this.flights.filter((flight) => landing(flight) <= nowMs).sort((a, b) => landing(a) - landing(b) || a.id - b.id);
    for (const flight of due) {
      // Ein früherer Empfänger kann inzwischen alles abgebrochen haben.
      if (this.take(flight)) {
        this.events.land(flight, landing(flight));
      }
    }
  }

  cancelAll(reason: string): void {
    for (const flight of [...this.flights]) {
      if (this.take(flight)) {
        this.events.cancel?.(flight, reason);
      }
    }
  }

  private take(flight: Flight<T>): boolean {
    if (!this.flights.includes(flight)) return false;
    this.flights = this.flights.filter((entry) => entry !== flight);
    return true;
  }
}
