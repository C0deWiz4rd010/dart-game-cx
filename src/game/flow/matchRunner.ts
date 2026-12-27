import type { GameClock } from './GameClock';
import { createMatch, reduce, skipToHuman, type FlowDeps, type FlowEffect, type FlowEvent, type FlowStep, type MatchConfig, type MatchState } from './matchFlow';

const PAUSE_REASON = 'match';

/**
 * Verbindet den Ablauf mit der Spieluhr und verteilt seine Effekte.
 * Fehler der Darstellung werden gemeldet und halten das Match nicht an.
 */
export class MatchRunner {
  private current: MatchState | null = null;
  private queue: ((state: MatchState | null) => FlowStep | null)[] = [];
  private busy = false;
  private disposed = false;
  private readonly stopTicks: () => void;

  /** `snapshot` bekommt den Stand nach jedem Dart, an jeder Aufnahmegrenze und beim Pausieren, nach dem Ende `null`. */
  constructor(
    private readonly deps: FlowDeps,
    private readonly clock: GameClock,
    private readonly sink: (effect: FlowEffect, state: MatchState) => void,
    private readonly snapshot: (state: MatchState | null) => void = () => undefined,
    /** Bekommt den Stand beim Verlassen. */
    private readonly leave: (state: MatchState) => void = snapshot
  ) {
    this.stopTicks = clock.onStep((dtMs) => this.send({ t: 'tick', dtMs }));
  }

  get state(): MatchState | null {
    return this.current;
  }

  start(cfg: MatchConfig): void {
    this.begin(() => createMatch(cfg, this.deps));
  }

  restore(state: MatchState): void {
    this.begin(() => state);
  }

  send(ev: FlowEvent): void {
    this.run((state) => state && reduce(state, ev, this.deps));
  }

  /** Spult bis zum nächsten eigenen Wurf vor. */
  skip(): void {
    this.run((state) => state && skipToHuman(state, this.deps));
  }

  /** Sichert den Stand genau jetzt, etwa beim Verlassen. Sonst liefe eine Uhr beim Weiterspielen noch einmal ab dem letzten Dart. */
  keep(): void {
    const { current } = this;
    if (!current || this.disposed || current.phase === 'result' || current.phase === 'aborted') return;
    this.guard(() => this.leave(reduce(current, { t: 'holdCancel' }, this.deps).state));
  }

  dispose(): void {
    this.keep();
    this.disposed = true;
    this.queue = [];
    this.current = null;
    this.stopTicks();
    this.clock.resume(PAUSE_REASON);
  }

  private begin(create: () => MatchState): void {
    this.run(() => {
      const state = create();
      // Vom vorigen Match können noch Darts stecken.
      return { state, effects: [{ t: 'clearDarts' }, { t: 'phase', phase: state.phase }] };
    });
  }

  /** Der Empfänger darf selbst Ereignisse senden. Sie warten, bis alle Effekte des laufenden verteilt sind. */
  private run(step: (state: MatchState | null) => FlowStep | null): void {
    if (this.disposed) return;
    this.queue.push(step);
    if (this.busy) return;
    this.busy = true;
    try {
      for (let next = this.queue.shift(); next; next = this.queue.shift()) this.apply(next(this.current));
    } finally {
      this.busy = false;
    }
  }

  private apply(step: FlowStep | null): void {
    if (!step || step.state === this.current) return;
    const { state, effects } = step;
    const pausedNow = state.paused && !this.current?.paused;
    this.current = state;
    // Mit der Uhr stehen auch fliegende Darts still.
    if (state.paused) this.clock.pause(PAUSE_REASON);
    else this.clock.resume(PAUSE_REASON);

    const entered = effects.some((effect) => effect.t === 'phase');
    // Vorspulen läuft über Aufnahmegrenzen hinweg und endet erst dahinter.
    const boundary = effects.some((effect) => effect.t === 'dartScored' || effect.t === 'visitClosed') || (entered && ['intro', 'visitEnd', 'unitEnd'].includes(state.phase));
    const isOver = entered && (state.phase === 'result' || state.phase === 'aborted');
    if (!isOver && (pausedNow || boundary)) this.guard(() => this.snapshot(state));
    for (const effect of effects) {
      if (this.disposed) break;
      this.guard(() => this.sink(effect, state));
    }
    // Erst wenn alles gebucht ist. Schließt vorher jemand die App, wird der letzte Dart eben noch einmal gewertet.
    if (isOver) this.guard(() => this.snapshot(null));
  }

  private guard(call: () => void): void {
    try {
      call();
    } catch (error) {
      console.error(error);
    }
  }
}
