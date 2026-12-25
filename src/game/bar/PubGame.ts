import { planDart } from '../ai/planDart';
import { rivalById } from '../ai/roster';
import type { FigureId } from '../characters/figures';
import type { PointMm } from '../rules/board';
import { applyDart, beginVisit, DARTS_PER_VISIT, toScoredDart, visitScore, type X01Config, type X01Visit } from '../rules/x01';
import type { SettledThrow } from '../throw/settleLanding';

export type Seat = 0 | 1;

/** Kurz genug, dass man auch einmal ein Ende sieht. */
const CONFIG: X01Config = { start: 170, out: 'single' };

/** Ein Dart samt dem, was er bewirkt. Gewertet ist er schon beim Loslassen, zu sehen erst beim Einschlag. */
export interface PubDart {
  thrown: SettledThrow;
  /** Darts, die vorher schon steckten. */
  stuck: readonly PointMm[];
  visitOver: boolean;
  /** Punkte der Aufnahme, sobald sie vorbei ist. */
  score: number;
}

/** Partie zweier Gäste gegeneinander, mit derselben Stärke wie gegen den Spieler. */
export class PubGame {
  readonly rests: [number, number] = [CONFIG.start, CONFIG.start];
  seat: Seat = 0;
  winner: Seat | null = null;
  private visit: X01Visit = beginVisit(CONFIG.start);
  private stuck: PointMm[] = [];
  private visits = 0;

  constructor(readonly who: readonly [FigureId, FigureId], private readonly seed: number) {}

  throwDart(): PubDart {
    const { seat, visit, stuck } = this;
    const dart = visit.darts.length as 0 | 1 | 2;
    const thrown = planDart({
      stuck,
      key: { matchSeed: this.seed, leg: 0, visit: this.visits, seat, dart },
      rival: rivalById(this.who[seat]),
      strengthOffset: 0,
      rest: visit.rest,
      dartsLeft: (DARTS_PER_VISIT - dart) as 1 | 2 | 3,
      out: CONFIG.out,
      opponentRest: this.rests[1 - seat]
    });
    const result = applyDart(CONFIG, visit, toScoredDart(thrown.settled));
    this.visit = result.visit;
    if (thrown.settled.kind === 'stuck') this.stuck = [...stuck, thrown.settled.point];
    if (result.visitOver) this.rests[seat] = result.visit.rest;
    if (result.verdict.kind === 'checkout') this.winner = seat;
    return { thrown, stuck, visitOver: result.visitOver, score: visitScore(result.visit, result.verdict) };
  }

  /** Die Darts sind aus der Scheibe, der andere ist dran. */
  pass(): void {
    this.seat = (1 - this.seat) as Seat;
    this.visits += 1;
    this.stuck = [];
    this.visit = beginVisit(this.rests[this.seat]);
  }
}
