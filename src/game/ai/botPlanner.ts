import type { FlowDeps } from '../flow/matchFlow';
import type { ClockState } from '../flow/modes/clockMode';
import type { X01State } from '../flow/modes/x01Mode';
import { boardOf } from '../rules/board';
import type { CricketState } from '../rules/cricket';
import { DARTS_PER_VISIT } from '../rules/x01';
import { planDart, type BotThrow } from './planDart';
import { planClock, planCricket, planMarksDart } from './planMarks';
import { rivalById } from './roster';

/** Verbindet den Ablauf mit der KI. Gegner gibt es bei x01, Rund um die Uhr und Cricket. */
export const planBotDart: FlowDeps['planBotDart'] = (state, key) => {
  const { seat, seats, stuck, format } = state;
  const { rivalId, strengthOffset } = seats[seat];
  const input: BotThrow = { stuck, key, rival: rivalById(rivalId ?? ''), strengthOffset, board: boardOf(format) };
  switch (format.mode) {
    case 'x01': {
      const { cfg, rests } = state.mode as X01State;
      return planDart({
        ...input,
        rest: rests[seat],
        dartsLeft: (DARTS_PER_VISIT - key.dart) as 1 | 2 | 3,
        out: cfg.out,
        opponentRest: seats.length > 1 ? rests[1 - seat] : null
      });
    }
    case 'clock':
      return planMarksDart(input, planClock(state.mode as ClockState, seat));
    case 'cricket':
      return planMarksDart(input, planCricket(state.mode as CricketState, seat));
    default:
      throw new Error(`Modus ohne Gegner: ${format.mode}`);
  }
};
