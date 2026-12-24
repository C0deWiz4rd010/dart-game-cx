import type { FlowDeps } from '../flow/matchFlow';
import type { X01State } from '../flow/modes/x01Mode';
import { DARTS_PER_VISIT } from '../rules/x01';
import { planDart } from './planDart';
import { rivalById } from './roster';

/** Verbindet den Ablauf mit der KI. Gegner gibt es nur bei x01. */
export const planBotDart: FlowDeps['planBotDart'] = (state, key) => {
  if (state.format.mode !== 'x01') throw new Error(`Modus ohne Gegner: ${state.format.mode}`);
  const { cfg, rests } = state.mode as X01State;
  const { rivalId, strengthOffset } = state.seats[state.seat];
  return planDart({
    rest: rests[state.seat],
    dartsLeft: (DARTS_PER_VISIT - key.dart) as 1 | 2 | 3,
    out: cfg.out,
    stuck: state.stuck,
    opponentRest: state.seats.length > 1 ? rests[1 - state.seat] : null,
    key,
    rival: rivalById(rivalId ?? ''),
    strengthOffset
  });
};
