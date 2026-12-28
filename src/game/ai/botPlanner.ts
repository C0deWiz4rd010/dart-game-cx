import { replayThrow } from '../extras/ghosts';
import type { FlowDeps, MatchState } from '../flow/matchFlow';
import type { ClockState } from '../flow/modes/clockMode';
import { isShut, type X01State } from '../flow/modes/x01Mode';
import { boardOf } from '../rules/board';
import type { CricketState } from '../rules/cricket';
import type { DartKey } from '../rules/rng';
import { engineFor } from '../flow/matchSetup';
import { DARTS_PER_VISIT } from '../rules/x01';
import { swellSpread } from '../flow/swell';
import { nervesOf } from './nerves';
import { planDart, type BotThrow } from './planDart';
import { planClock, planCricket, planMarksDart } from './planMarks';
import { banksNow, planWorthDart } from './planWorth';
import { rivalById } from './roster';

/** Im Stechen gibt es keinen gespeicherten Wurf, da zielt der Geist so gut wie Bruno. */
const GHOST_STAND_IN = 'bruno';

/** Rest, bei dem niemand an ein Ende denkt. */
const SCORING_ONLY = 1001;

const throwOf = (state: MatchState, key: DartKey): BotThrow => {
  const { seat, seats, stuck, format } = state;
  const { rivalId, strengthOffset, ghost, practice } = seats[seat];
  return { stuck, key, practice, rival: rivalById(rivalId ?? (ghost ? GHOST_STAND_IN : '')), strengthOffset, board: boardOf(format), ...(state.pulse && { nerves: nervesOf(state, seat) }), ...(state.format.swell && { rock: swellSpread(state) }) };
};

/** Sichern oder weiter riskieren, nur in Modi mit `bank`. */
export const botBanks: NonNullable<FlowDeps['botBanks']> = (state, key) => {
  const engine = engineFor(state.format.mode);
  if (!engine.bank?.(state.mode, state.seat)) return false;
  return banksNow(throwOf(state, key), (field) => engine.worth?.(state.mode, state.seat, field) ?? 0);
};

/** Verbindet den Ablauf mit der KI. Im Training, bei den Finishes und in der Challenge gibt es keine Gegner. */
export const planBotDart: FlowDeps['planBotDart'] = (state, key) => {
  const { seat, seats, format } = state;
  const { ghost } = seats[seat];
  if (ghost && !state.playoff) {
    const replay = replayThrow(ghost, state.unitDarts[seat]);
    if (replay) return replay;
  }
  const input = throwOf(state, key);
  if (state.playoff) return planMarksDart(input, { field: 'D25', threatened: false });
  const dartsLeft = (DARTS_PER_VISIT - key.dart) as 1 | 2 | 3;
  switch (format.mode) {
    case 'x01': {
      const { cfg, rests, only } = state.mode as X01State;
      return planDart({
        ...input,
        rest: rests[seat],
        dartsLeft,
        out: cfg.out,
        // Zählen nur Doppel, sammelt er welche, bis eines davon das Leg beendet.
        shut: only ? rests[seat] > 40 : isShut(state.mode as X01State, seat),
        opponentRest: seats.length > 1 ? Math.min(...rests.filter((_, i) => i !== seat)) : null
      });
    }
    case 'countup':
      return planDart({ ...input, rest: SCORING_ONLY, dartsLeft, out: 'double', opponentRest: null });
    case 'clock':
      return planMarksDart(input, planClock(state.mode as ClockState, seat));
    case 'cricket':
      return planMarksDart(input, planCricket(state.mode as CricketState, seat));
    default: {
      const { worth } = engineFor(format.mode);
      if (!worth) throw new Error(`Modus ohne Gegner: ${format.mode}`);
      return planWorthDart(input, (field) => worth(state.mode, seat, field));
    }
  }
};
