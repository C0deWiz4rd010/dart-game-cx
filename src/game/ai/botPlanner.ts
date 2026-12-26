import type { FlowDeps } from '../flow/matchFlow';
import type { ClockState } from '../flow/modes/clockMode';
import { isShut, type X01State } from '../flow/modes/x01Mode';
import { boardOf } from '../rules/board';
import type { CricketState } from '../rules/cricket';
import { DARTS_PER_VISIT } from '../rules/x01';
import { planDart, type BotThrow } from './planDart';
import { planClock, planCricket, planMarksDart } from './planMarks';
import { rivalById } from './roster';

/** Rest, bei dem niemand an ein Ende denkt. */
const SCORING_ONLY = 1001;

/** Verbindet den Ablauf mit der KI. Im Training, bei den Finishes und in der Challenge gibt es keine Gegner. */
export const planBotDart: FlowDeps['planBotDart'] = (state, key) => {
  const { seat, seats, stuck, format } = state;
  const { rivalId, strengthOffset } = seats[seat];
  const input: BotThrow = { stuck, key, rival: rivalById(rivalId ?? ''), strengthOffset, board: boardOf(format) };
  if (state.playoff) return planMarksDart(input, { field: 'D25', threatened: false });
  const dartsLeft = (DARTS_PER_VISIT - key.dart) as 1 | 2 | 3;
  switch (format.mode) {
    case 'x01': {
      const { cfg, rests } = state.mode as X01State;
      return planDart({
        ...input,
        rest: rests[seat],
        dartsLeft,
        out: cfg.out,
        shut: isShut(state.mode as X01State, seat),
        opponentRest: seats.length > 1 ? Math.min(...rests.filter((_, i) => i !== seat)) : null
      });
    }
    case 'countup':
      return planDart({ ...input, rest: SCORING_ONLY, dartsLeft, out: 'double', opponentRest: null });
    case 'clock':
      return planMarksDart(input, planClock(state.mode as ClockState, seat));
    case 'cricket':
      return planMarksDart(input, planCricket(state.mode as CricketState, seat));
    default:
      throw new Error(`Modus ohne Gegner: ${format.mode}`);
  }
};
