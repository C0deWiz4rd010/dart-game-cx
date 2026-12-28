import { canFinish } from '../rules/checkout';
import { restOf } from '../flow/rest';
import type { FlowEffect, MatchState } from '../flow/matchFlow';

// Was der Ansager wann ruft. Reine Rechnung aus dem Ablauf, gesprochen wird in `Announcer.ts`.

export const CALLERS = ['arena', 'donner', 'schotte'] as const;
export type CallerId = (typeof CALLERS)[number];

export interface CallerSettings {
  on: boolean;
  voice: CallerId;
  /** `all` ruft jede Aufnahme aus, `big` nur die großen Momente. */
  when: 'all' | 'big';
  /** 0.3 bis 1.3, 1 ist so laut wie gedacht. */
  gain: number;
}

export const CALLER_DEFAULT: CallerSettings = { on: false, voice: 'arena', when: 'all', gain: 1 };
export const CALLER_GAIN = { min: 0.3, max: 1.3, step: 0.1 } as const;

/** Ab hier ist es auch mit „nur große Momente“ einen Ruf wert. */
const BIG = 140;

export interface Call {
  /** Name in `ansager.json`: Punkte, `null` für „No score“, `r40` für „You require forty“ und die Rufe drumherum. */
  id: string;
  /** Ein Ergebnis fällt dem vorigen Satz ins Wort, alles andere wartet, bis er ausgeredet hat. */
  waits: boolean;
}

/** Merkt sich, was in diesem Match schon gesagt ist. */
export interface CallLog {
  /** Zuletzt angesagte Aufnahme. */
  turn: string;
  /** Um Ruhe bittet er nur einmal. */
  hushed: boolean;
}

export const freshLog = (): CallLog => ({ turn: '', hushed: false });

/** Der Satz zu diesem Ereignis, `null`, wenn er schweigt. */
export const callFor = (effect: FlowEffect, state: MatchState, when: CallerSettings['when'], log: CallLog): Call | null => {
  if (state.format.mode !== 'x01') return null;
  switch (effect.t) {
    case 'visitClosed': {
      // Wer gerade ausgemacht hat, hört gleich etwas Besseres.
      if (state.phase === 'unitEnd' || state.phase === 'result') return null;
      const score = effect.bust ? 0 : effect.score;
      return when === 'all' || score >= BIG ? { id: score === 0 ? 'null' : String(score), waits: false } : null;
    }
    case 'unitWon':
      return state.phase === 'unitEnd' && !effect.unfinished ? { id: 'leg', waits: false } : null;
    case 'matchWon':
      return { id: 'match', waits: false };
    case 'phase': {
      if ((effect.phase !== 'aiming' && effect.phase !== 'botAiming') || state.phase !== effect.phase || state.dartInVisit > 0) return null;
      const turn = `${state.unitNo}-${state.visitNo}`;
      if (log.turn === turn) return null;
      log.turn = turn;
      if (state.visitNo === 0) return { id: 'los', waits: true };
      const { seat, unitsWon, unitsToWin } = state;
      const left = restOf(state, seat);
      if (!left || !canFinish(left.rest, 3, left.out)) return null;
      if (!log.hushed && unitsWon[seat] >= unitsToWin - 1) {
        log.hushed = true;
        return { id: 'ruhe', waits: true };
      }
      return when === 'all' ? { id: `r${left.rest}`, waits: true } : null;
    }
    default:
      return null;
  }
};
