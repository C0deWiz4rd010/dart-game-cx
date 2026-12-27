import type { MatchState } from '../flow/matchFlow';
import type { AssistId } from './assist';

/** So viele klare Siege oder Niederlagen hintereinander, bis die Ergebniskarte eine andere Wurfhilfe anbietet. */
export const STREAK = 3;
/** Ein Sieg ist klar, wenn kein Leg verloren ging und der eigene Schnitt um diesen Faktor höher war. */
export const CLEAR = 1.15;

const HARDER: Partial<Record<AssistId, AssistId>> = { locker: 'normal' };
const EASIER: Partial<Record<AssistId, AssistId>> = { profi: 'normal', normal: 'locker' };

export interface AssistRun {
  assist: AssistId;
  /** Klare Siege hintereinander, Niederlagen zählen nach unten. */
  streak: number;
  /** Schon angeboten. Jede Hilfe wird nur einmal vorgeschlagen, wer ablehnt, hat seine Ruhe. */
  offered: AssistId[];
}

export type MatchEnd = 'clear' | 'close' | 'lost';

/** Wie das Match für den Spieler ausging. `null`, wo zu viel Glück dabei ist oder nicht nur er und ein Computergegner werfen. */
export const endOf = ({ format, seats, winner, unitsWon, stats }: MatchState): MatchEnd | null => {
  const own = seats.findIndex(({ profile }) => profile === 'owner');
  const other = 1 - own;
  if (format.mode !== 'x01' || seats.length !== 2 || own < 0 || winner === null || seats[other].kind !== 'bot' || seats[other].ghost) return null;
  if (winner !== own) return 'lost';
  const average = (seat: number): number => stats[seat].points / Math.max(1, stats[seat].darts);
  return unitsWon[other] === 0 && average(own) >= CLEAR * average(other) ? 'clear' : 'close';
};

/** Zählt weiter und sagt, ob jetzt eine andere Wurfhilfe passt. Umgestellt wird hier nichts. */
export const adviseAssist = (before: AssistRun | undefined, assist: AssistId, end: MatchEnd): { run: AssistRun; offer: AssistId | null } => {
  const known = before?.offered ?? [];
  const old = before?.assist === assist ? before.streak : 0;
  const streak = end === 'close' ? 0 : end === 'clear' ? Math.max(0, old) + 1 : Math.min(0, old) - 1;
  const next = streak >= STREAK ? HARDER[assist] : streak <= -STREAK ? EASIER[assist] : undefined;
  return { run: { assist, streak, offered: known }, offer: next && !known.includes(next) ? next : null };
};

/** Das Angebot stand auf der Karte. Danach wird neu gezählt. */
export const offered = (run: AssistRun, offer: AssistId): AssistRun => ({ ...run, streak: 0, offered: [...run.offered.filter((id) => id !== offer), offer] });
