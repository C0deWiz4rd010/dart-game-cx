import type { FlowEffect, MatchState } from '../flow/matchFlow';
import type { SaveV2 } from '../save/schema';
import { betterThrow } from './bestThrow';
import { countErrands, startErrands, type ErrandRun, type Finished } from './errands';
import { bookGoals, countGoals, startGoals, type GoalNews, type GoalRun } from './goals';
import { followGhost, ghostsOf, isBetter, startGhost, type GhostRun } from './ghosts';
import { bookWeekly, weekOf, type WeeklyResult } from './weekly';

export type ExtraNews = { t: 'goal'; news: GoalNews } | { t: 'errand'; done: Finished } | { t: 'weekly'; result: WeeklyResult };

/** Was der Spielstand dafür können muss. */
interface Store {
  readonly data: SaveV2;
  update(edit: (save: SaveV2) => void): void;
}

/** Schreibt während eines Matches Aufträge, Geist, Wurf des Tages und den Automaten der Woche mit. */
export class ExtrasKeeper {
  private errands: ErrandRun | null = null;
  private ghost: GhostRun | null = null;
  private goals: GoalRun | null = null;
  private set = '';

  constructor(private readonly store: Store, private readonly today: () => string) {}

  begin(state: MatchState): void {
    this.errands = startErrands(state);
    this.goals = startGoals(state);
    this.ghost = startGhost(state);
    this.set = state.seats.find(({ profile }) => profile === 'owner')?.gear?.set ?? '';
  }

  /** Zählt dieses Match für Aufträge? */
  get counts(): boolean {
    return this.errands !== null;
  }

  /** Danach zählt nichts mehr, etwa im Tutorial. */
  end(): void {
    this.errands = null;
    this.goals = null;
    this.ghost = null;
  }

  /** Gerechnet wird erst im frischen Spielstand. Sonst zahlte derselbe Auftrag in einem zweiten Tab noch einmal. */
  follow(effect: FlowEffect, state: MatchState): ExtraNews[] {
    const { store } = this;
    const news: ExtraNews[] = [];
    if (this.errands) {
      const { seat } = this.errands;
      const before = this.errands;
      const { run, errands } = countErrands(store.data, before, effect, state);
      this.errands = run;
      const best = betterThrow(store.data.bestThrow, effect, seat, { day: this.today(), board: state.format.board ?? 'steel', set: this.set });
      if (store.data.errands && errands !== store.data.errands) {
        store.update((save) => {
          const { errands: fresh, finished } = countErrands(save, before, effect, state);
          save.errands = fresh;
          save.wallet.coins += finished.reduce((sum, { coins }) => sum + coins, 0);
          news.push(...finished.map((done) => ({ t: 'errand' as const, done })));
        });
      }
      if (best) store.update((save) => void (save.bestThrow = best));
    }
    if (this.goals) {
      const before = this.goals;
      const { run, goals } = countGoals(store.data, before, effect, state);
      this.goals = run;
      if (goals !== store.data.goals) store.update((save) => void news.push(...bookGoals(save, before, effect, state).map((news) => ({ t: 'goal' as const, news }))));
    }
    if (this.ghost) {
      const { key } = this.ghost;
      const { run, won } = followGhost(this.ghost, effect, state);
      this.ghost = run;
      const next = won && { ...won, day: this.today(), set: this.set };
      if (next && isBetter(next, ghostsOf(store.data)[key])) {
        store.update((save) => {
          if (isBetter(next, ghostsOf(save)[key])) save.ghosts = { ...ghostsOf(save), [key]: next };
        });
      }
    }
    if (effect.t === 'phase' && effect.phase === 'result') {
      const now = weekOf(this.today());
      if (bookWeekly(store.data, state, now)) {
        store.update((save) => {
          const result = bookWeekly(save, state, now);
          if (!result) return;
          save.weekly = result.weekly;
          save.wallet.coins += result.coins;
          news.push({ t: 'weekly', result });
        });
      }
    }
    return news;
  }
}
