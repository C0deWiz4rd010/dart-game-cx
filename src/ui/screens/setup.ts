import { RIVALS } from '../../game/ai/roster';
import { botSeat, humanSeat, x01Format } from '../../game/flow/matchSetup';
import type { SeatConfig } from '../../game/flow/matchFlow';
import type { MatchFormat } from '../../game/flow/modeEngine';
import type { OutRule } from '../../game/rules/x01';

export interface SetupChoice {
  /** `solo`, `guest` oder die Kennung eines Gegners. */
  opponent: string;
  start: 170 | 301 | 501;
  out: OutRule;
  legs: number;
  strength: number;
}

export interface SetupNames {
  owner: string;
  guest: string;
}

export interface MatchRequest {
  format: MatchFormat;
  seats: SeatConfig[];
}

export const DEFAULT_CHOICE: SetupChoice = { opponent: 'kalle', start: 301, out: 'single', legs: 1, strength: 0 };

export const requestOf = (choice: SetupChoice, names: SetupNames): MatchRequest => {
  const owner = humanSeat(names.owner, 'owner');
  const rival = RIVALS.find((entry) => entry.id === choice.opponent);
  const other = rival ? [botSeat(rival.name, rival.id, choice.strength)] : choice.opponent === 'guest' ? [humanSeat(names.guest, 'guest')] : [];
  return { format: x01Format(choice.start, choice.out, choice.legs), seats: [owner, ...other] };
};
