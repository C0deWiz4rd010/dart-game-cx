import type { OutRule } from '../rules/x01';
import { twoHumans, type MatchConfig, type MatchState, type Seat, type SeatConfig } from './matchFlow';
import type { MatchFormat, ModeEngine, ModeId } from './modeEngine';
import { challengeMode } from './modes/challengeMode';
import { clockMode } from './modes/clockMode';
import { cricketMode } from './modes/cricketMode';
import { finishMode } from './modes/finishMode';
import { practiceMode } from './modes/practiceMode';
import { x01Mode } from './modes/x01Mode';

const ENGINES: Record<ModeId, ModeEngine> = {
  x01: x01Mode,
  practice: practiceMode,
  challenge: challengeMode,
  clock: clockMode,
  finish: finishMode,
  cricket: cricketMode
};

export const engineFor = (mode: ModeId): ModeEngine => {
  // Gespeicherte Stände können einen Modus nennen, den es nicht gibt.
  const engine = ENGINES[mode] as ModeEngine | undefined;
  if (!engine) throw new Error(`Modus ohne Regeln: ${mode}`);
  return engine;
};

export const x01Format = (start: 170 | 301 | 501, out: OutRule, legsToWin = 1): MatchFormat => ({ mode: 'x01', start, out, legsToWin });
export const PRACTICE_FORMAT: MatchFormat = { mode: 'practice', legsToWin: 1 };
export const CHALLENGE_FORMAT: MatchFormat = { mode: 'challenge', legsToWin: 1 };

export const CLOCK_FORMAT: MatchFormat = { mode: 'clock', legsToWin: 1 };
export const FINISH_FORMAT: MatchFormat = { mode: 'finish', out: 'double', legsToWin: 1 };
export const CRICKET_FORMAT: MatchFormat = { mode: 'cricket', legsToWin: 1 };

export const humanSeat = (name: string, profile: 'owner' | 'guest'): SeatConfig => ({
  kind: 'human',
  name,
  profile,
  rivalId: null,
  strengthOffset: 0
});

export const botSeat = (name: string, rivalId: string, strengthOffset = 0): SeatConfig => ({
  kind: 'bot',
  name,
  profile: null,
  rivalId,
  strengthOffset
});

export const matchConfig = (format: MatchFormat, seats: SeatConfig[], seed: number, starter: Seat = 0): MatchConfig => ({
  matchId: seed.toString(36),
  seed,
  format,
  seats,
  starter
});

/** Zu zweit beginnt bei der Revanche der andere. Gegen einen Bot fängt immer derselbe Platz an. */
export const rematchConfig = (state: MatchState, seed: number): MatchConfig => {
  // Der Anwurf wechselt mit jedem Leg, der erste ergibt sich also aus der Legzahl.
  const first = state.seats.length === 2 ? (state.starter + state.unitNo) % 2 : 0;
  return matchConfig(state.format, state.seats, seed, (twoHumans(state) ? 1 - first : first) as Seat);
};

/** Schlüssel für den Bestwert, z. B. `x01:501:double` oder `clock`. `null` in Modi, in denen wenige Darts nichts bedeuten. */
export const bestKey = ({ mode, start, out, board }: MatchFormat): string | null => {
  // Auf der Lochscheibe sind die Felder größer, deshalb zählt sie für sich.
  const end = board === 'soft' ? ':soft' : '';
  if (mode === 'clock') return mode + end;
  return mode === 'x01' && start && out ? `${mode}:${start}:${out}${end}` : null;
};

/** Wenigste Darts gewinnen. Ohne bisherigen Wert zählt der neue. */
export const fewerDarts = (best: number | null | undefined, darts: number): number =>
  best === null || best === undefined ? darts : Math.min(best, darts);
