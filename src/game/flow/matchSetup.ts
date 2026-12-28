import type { OutRule } from '../rules/x01';
import { type MatchConfig, type MatchState, type Seat, type SeatConfig } from './matchFlow';
import type { ArcadeModeId, MatchFormat, ModeEngine, ModeId } from './modeEngine';
import type { SkillId } from '../rpg/state';
import type { ProfileId } from '../save/schema';
import { ARCADE_ENGINES } from './modes/arcadeModes';
import { challengeMode } from './modes/challengeMode';
import { clockMode } from './modes/clockMode';
import { countUpMode } from './modes/countUpMode';
import { cricketMode } from './modes/cricketMode';
import { drillMode } from './modes/drillMode';
import { finishMode } from './modes/finishMode';
import { practiceMode } from './modes/practiceMode';
import { x01Mode } from './modes/x01Mode';

const ENGINES: Record<ModeId, ModeEngine> = {
  x01: x01Mode,
  practice: practiceMode,
  challenge: challengeMode,
  clock: clockMode,
  finish: finishMode,
  cricket: cricketMode,
  countup: countUpMode,
  drill: drillMode,
  ...ARCADE_ENGINES
};

export const engineFor = (mode: ModeId): ModeEngine => {
  // Gespeicherte Stände können einen Modus nennen, den es nicht gibt.
  const engine = ENGINES[mode] as ModeEngine | undefined;
  if (!engine) throw new Error(`Modus ohne Regeln: ${mode}`);
  return engine;
};

export const x01Format = (start: NonNullable<MatchFormat['start']>, out: OutRule, legsToWin = 1): MatchFormat => ({ mode: 'x01', start, out, legsToWin });
export const PRACTICE_FORMAT: MatchFormat = { mode: 'practice', legsToWin: 1 };
/** Probewurf aus der Werkbank. */
export const TEST_FORMAT: MatchFormat = { mode: 'practice', darts: 5, legsToWin: 1 };
export const COUNT_UP_FORMAT: MatchFormat = { mode: 'countup', legsToWin: 1 };
export const CHALLENGE_FORMAT: MatchFormat = { mode: 'challenge', legsToWin: 1 };

export const CLOCK_FORMAT: MatchFormat = { mode: 'clock', legsToWin: 1 };
export const FINISH_FORMAT: MatchFormat = { mode: 'finish', out: 'double', legsToWin: 1 };
export const CRICKET_FORMAT: MatchFormat = { mode: 'cricket', legsToWin: 1 };

/** Ein Modus, den es nur am Automaten gibt. */
export const arcadeModeFormat = (mode: ArcadeModeId): MatchFormat => ({ mode, legsToWin: 1, board: 'soft' });

/** Eine Übung in der Trainingsecke. */
export const drillFormat = (drill: SkillId): MatchFormat => ({ mode: 'drill', drill, legsToWin: 1, board: 'soft' });

/** Zum Üben, ohne Eintrag bei den Matches und ohne etwas zum Fortsetzen. */
export const isTraining = (mode: ModeId): boolean => mode === 'practice' || mode === 'drill';

export const humanSeat = (name: string, profile: ProfileId): SeatConfig => ({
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

/** Bei der Revanche beginnt der Nächste, auch gegen Computergegner. */
export const rematchConfig = (state: MatchState, seed: number): MatchConfig => {
  // Der Anwurf wechselt mit jedem Leg, der erste ergibt sich also aus der Legzahl.
  const n = state.seats.length;
  const first = (((state.starter - state.unitNo) % n) + n) % n;
  return matchConfig(state.format, state.seats, seed, (first + 1) % n);
};

/** Schlüssel für den Bestwert, z. B. `x01:501:double` oder `clock`. `null` in Modi, in denen wenige Darts nichts bedeuten. */
export const bestKey = ({ mode, start, out, in: opening, board, only, rests, house }: MatchFormat): string | null => {
  // Mit Sonderregeln ist es nicht mehr dasselbe Spiel.
  if (only || rests || house?.rules.includes('odd')) return null;
  // Auf der Lochscheibe sind die Felder größer, deshalb zählt sie für sich.
  const end = `${opening ? ':in' : ''}${board === 'soft' ? ':soft' : ''}`;
  if (mode === 'clock' || mode === 'ladder') return mode + end;
  return mode === 'x01' && start && out ? `${mode}:${start}:${out}${end}` : null;
};

/** In „Leiter und Rutsche“ startet weiter vorn, wer nicht beginnt. Ein Bestwert damit wäre allein nicht mehr zu schlagen. */
export const hasHeadStart = ({ format, starter }: Pick<MatchState, 'format' | 'starter'>, seat: number): boolean => format.mode === 'ladder' && starter !== seat;

/** Schlüssel für das höchste Ergebnis, `null` in Modi ohne Punktzahl. */
export const scoreKey = ({ mode, board }: MatchFormat): string | null =>
  engineFor(mode).score ? `${mode}${board === 'soft' ? ':soft' : ''}` : null;

/** Wenigste Darts gewinnen. Ohne bisherigen Wert zählt der neue. */
export const fewerDarts = (best: number | null | undefined, darts: number): number =>
  best === null || best === undefined ? darts : Math.min(best, darts);
