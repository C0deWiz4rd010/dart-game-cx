/** Feste Schrittweite der Spielzeit. */
export const STEP_MS = 1000 / 120;
const MAX_FRAME_MS = 250;

interface Timer {
  dueMs: number;
  order: number;
  run: () => void;
}

/**
 * Spieluhr mit festen Schritten, unabhängig von der Bildrate und pausierbar.
 * Für das Loslass-Timing wird sie nie benutzt, dort zählt nur `event.timeStamp`.
 */
export class GameClock {
  private steps = 0;
  private remainderMs = 0;
  private lastFrameMs: number | null = null;
  private frozenMs = 0;
  private timerOrder = 0;
  private timers: Timer[] = [];
  private readonly listeners = new Set<(dtMs: number, nowMs: number) => void>();
  private readonly reasons = new Set<string>();

  /** Summe aller Schritte. */
  get nowMs(): number {
    return this.steps * STEP_MS;
  }

  /** Zeit für die Darstellung, zwischen zwei Schritten weiterlaufend. */
  get renderMs(): number {
    return this.nowMs + this.remainderMs;
  }

  get paused(): boolean {
    return this.reasons.size > 0;
  }

  /** Einmal je Bild aufrufen. Liefert die Zahl der ausgeführten Schritte. */
  frame(rafMs: number): number {
    const delta = this.lastFrameMs === null ? 0 : Math.min(Math.max(rafMs - this.lastFrameMs, 0), MAX_FRAME_MS);
    this.lastFrameMs = rafMs;
    if (this.paused) return 0;

    const frozen = Math.min(this.frozenMs, delta);
    this.frozenMs -= frozen;
    this.remainderMs += delta - frozen;

    let executed = 0;
    while (this.remainderMs >= STEP_MS - 1e-9 && !this.paused && this.frozenMs === 0) {
      this.remainderMs = Math.max(this.remainderMs - STEP_MS, 0);
      this.steps += 1;
      executed += 1;
      this.runTimers();
      this.listeners.forEach((listener) => listener(STEP_MS, this.nowMs));
    }
    return executed;
  }

  onStep(listener: (dtMs: number, nowMs: number) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Ruft nach Ablauf der Spielzeit auf. Der Rückgabewert bricht ab. */
  after(ms: number, run: () => void): () => void {
    const timer: Timer = { dueMs: this.nowMs + ms, order: (this.timerOrder += 1), run };
    this.timers.push(timer);
    return () => {
      this.timers = this.timers.filter((entry) => entry !== timer);
    };
  }

  /** Mehrere Gründe können gleichzeitig pausieren, weiter geht es erst ohne jeden Grund. */
  pause(reason: string): void {
    this.reasons.add(reason);
  }

  resume(reason: string): void {
    if (this.reasons.delete(reason) && !this.paused) {
      this.lastFrameMs = null;
    }
  }

  /** Kurzes Einfrieren als Trefferpause. */
  holdMs(ms: number): void {
    this.frozenMs = Math.max(this.frozenMs, ms);
  }

  private runTimers(): void {
    const due = this.timers.filter((timer) => timer.dueMs <= this.nowMs + 1e-6);
    due.sort((a, b) => a.dueMs - b.dueMs || a.order - b.order);
    for (const timer of due) {
      if (!this.timers.includes(timer)) continue;
      this.timers = this.timers.filter((entry) => entry !== timer);
      timer.run();
    }
  }
}
