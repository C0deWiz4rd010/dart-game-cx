import type { ClipId, ThrowClip } from '../characters/types';
import { boardOf, type Field, type PointMm } from '../rules/board';
import type { DressedSet } from '../rpg/gear';
import { REPLAY, replayMs, type ThrowReplay } from '../three/ThrowReplay';
import type { MatchState } from './matchFlow';

/** Öfter zieht es sich. Einer davon bleibt immer für den Matchdart frei. */
const PER_MATCH = 2;
const HIGH_FINISH = 100;
/** Mit dem Talent „Zeitlupe“ gibt es eine mehr, und schon ab dieser Aufnahme. */
const KEEN_FROM = 140;

export type BigKind = 'match' | 'oneEighty' | 'highFinish';

/** Ob die eben beendete Aufnahme eine Wiederholung verdient. Nur eigene Würfe, deren letzter Dart steckt. */
export const bigKind = (state: MatchState, isKeen = false): BigKind | null => {
  const { seats, seat, stuck, winner, phase, format, outcome, playoff, visitDarts } = state;
  const last = visitDarts[visitDarts.length - 1];
  if (seats[seat].profile !== 'owner' || seats.length < 2 || playoff || !last || last.bounced || stuck.length === 0 || format.mode === 'drill') return null;
  if (phase === 'result') return winner === seat ? 'match' : null;
  if (format.mode !== 'x01') return null;
  const points = visitDarts.reduce((sum, dart) => sum + dart.points, 0);
  if (points === 180) return 'oneEighty';
  if (isKeen && points >= KEEN_FROM) return 'highFinish';
  return outcome?.unitWonBy === seat && points >= HIGH_FINISH ? 'highFinish' : null;
};

interface Stage {
  set(): DressedSet;
  /** Wurf nach dem eigenen Spielstil. */
  clip(): ThrowClip | undefined;
  /** Mit dem Talent „Zeitlupe“. */
  keen(): boolean;
  /** Beide Figuren stehen da und Bewegung ist erwünscht. */
  ready(): boolean;
  started(): void;
  landed(point: PointMm, field: Field): void;
}

/** Zeigt die größten eigenen Würfe eines Matches noch einmal von außen. */
export class BigThrow {
  private shown = 0;
  private isMine = false;

  constructor(private readonly replay: Pick<ThrowReplay, 'play' | 'cancel' | 'isOn'>, private readonly stage: Stage) {}

  get isOn(): boolean {
    return this.isMine && this.replay.isOn;
  }

  reset(): void {
    this.shown = 0;
    this.isMine = false;
  }

  /** Beim Fortsetzen: Was schon zu sehen war, kommt nicht noch einmal. */
  hold(): void {
    this.shown = Infinity;
  }

  /** Liefert, wie lange die Wiederholung dauert, 0 ohne eine. `then` läuft danach, außer jemand überspringt sie. */
  show(state: MatchState, then?: () => void): number {
    const isKeen = this.stage.keen();
    const kind = bigKind(state, isKeen);
    if (!kind || this.shown >= PER_MATCH + (isKeen ? 1 : 0) - (kind === 'match' ? 0 : 1) || !this.stage.ready()) return 0;
    this.shown += 1;
    this.isMine = true;
    const { stuck, format } = state;
    const point = stuck[stuck.length - 1];
    const pace = kind === 'match' ? REPLAY.match : REPLAY.moment;
    const cheer: ClipId = kind === 'oneEighty' ? 'c180' : 'win';
    this.stage.started();
    this.replay.play({
      point,
      set: this.stage.set(),
      others: stuck.slice(0, -1),
      pace,
      clip: this.stage.clip(),
      cheer,
      calm: false,
      onLand: () => this.stage.landed(point, boardOf(format).fieldAt(point)),
      onDone: () => {
        this.isMine = false;
        then?.();
      }
    });
    return replayMs(pace);
  }

  /** Beendet nur die eigene Wiederholung, nicht die vom Knopf auf der Karte. */
  stop(): void {
    if (this.isMine) this.replay.cancel();
    this.isMine = false;
  }
}
