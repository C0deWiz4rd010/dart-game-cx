import type { FlowEffect, MatchState } from '../flow/matchFlow';
import type { SaveV2 } from '../save/schema';
import { betterThrow } from './bestThrow';
import { countErrands, startErrands, type ErrandRun, type Finished } from './errands';
import { followGhost, ghostsOf, isBetter, startGhost, type GhostRun } from './ghosts';
import { bookWeekly, type WeeklyResult } from './weekly';

export type ExtraNews = { t: 'errand'; done: Finished } | { t: 'weekly'; result: WeeklyResult };

/** Was der Spielstand dafür können muss. */
interface Store {
  readonly data: SaveV2;
  update(edit: (save: SaveV2) => void): void;
}

/** Schreibt während eines Matches Aufträge, Geist, Wurf des Tages und den Automaten der Woche mit. */
export class ExtrasKeeper {
  private errands: ErrandRun | null = null;
  private ghost: GhostRun | null = null;
  private set = '';

  constructor(private readonly store: Store, private readonly today: () => string) {}

  begin(state: MatchState): void {
    this.errands = startErrands(state);
    this.ghost = startGhost(state);
    this.set = state.seats.find(({ profile }) => profile === 'owner')?.gear?.set ?? '';
  }

  /** Danach zählt nichts mehr, etwa im Tutorial. */
  end(): void {
    this.errands = null;
    this.ghost = null;
  }

  follow(effect: FlowEffect, state: MatchState): ExtraNews[] {
    const { store } = this;
    const news: ExtraNews[] = [];
    if (this.errands) {
      const { seat } = this.errands;
      const { run, errands, finished } = countErrands(store.data, this.errands, effect, state);
      this.errands = run;
      const best = betterThrow(store.data.bestThrow, effect, seat, { day: this.today(), board: state.format.board ?? 'steel', set: this.set });
      if (errands !== store.data.errands && (finished.length > 0 || store.data.errands)) {
        store.update((save) => {
          save.errands = errands;
          save.wallet.coins += finished.reduce((sum, { coins }) => sum + coins, 0);
        });
      }
      if (best) store.update((save) => void (save.bestThrow = best));
      news.push(...finished.map((done) => ({ t: 'errand' as const, done })));
    }
    if (this.ghost) {
      const { key } = this.ghost;
      const { run, won } = followGhost(this.ghost, effect, state);
      this.ghost = run;
      const next = won && { ...won, day: this.today(), set: this.set };
      if (next && isBetter(next, ghostsOf(store.data)[key])) store.update((save) => void (save.ghosts = { ...ghostsOf(save), [key]: next }));
    }
    if (effect.t === 'phase' && effect.phase === 'result') {
      const result = bookWeekly(store.data, state);
      if (result) {
        store.update((save) => {
          save.weekly = result.weekly;
          save.wallet.coins += result.coins;
        });
        news.push({ t: 'weekly', result });
      }
    }
    return news;
  }
}
