import type { ChallengeState } from '../../game/flow/modes/challengeMode';
import type { ScoredDart } from '../../game/rules/x01';
import { CLOSED, CRICKET_NUMBERS, type CricketState } from '../../game/rules/cricket';
import { fieldById, type FieldId } from '../../game/rules/board';
import type { MatchState } from '../../game/flow/matchFlow';
import type { ModeId } from '../../game/flow/modeEngine';
import { CLOCK_NUMBERS, type ClockState } from '../../game/flow/modes/clockMode';
import { FINISH_COUNT, type FinishState } from '../../game/flow/modes/finishMode';
import type { CountUpState } from '../../game/flow/modes/countUpMode';
import { roundOf } from '../../game/flow/modes/rounds';
import { isShut, type X01State } from '../../game/flow/modes/x01Mode';
import { strings, fieldName } from '../strings';
import { arcadeDart, arcadeInfo, arcadeNote, arcadeRows, arcadeScore } from './arcadeViews';

/** Eine Zahl der Cricket-Tafel: Marken je Platz, 0 bis 3. */
export interface TallyCell {
  number: string;
  marks: number[];
  /** Bringt keinem mehr Punkte. */
  dead: boolean;
}

/** Nur dort ist die Summe der Felder zugleich das Ergebnis. Überall sonst sagen Schnitt und Summe nichts aus. */
export const countsPoints = (mode: ModeId): boolean => mode === 'x01' || mode === 'practice' || mode === 'countup';

export const numberName = (n: number): string => (n === 25 ? strings.hud.bull : String(n));

/** Die nächste verlangte Zahl, leer nach der letzten. */
export const clockNext = (state: MatchState, seat: number): string => {
  const next = CLOCK_NUMBERS[(state.mode as ClockState).done[seat]] as number | undefined;
  return next === undefined ? '' : numberName(next);
};

/** Feld, das ein Mensch gerade treffen soll, sofern der Modus eines vorgibt. */
export const targetOf = (state: MatchState): { id: FieldId; whole: boolean } | null => {
  if (state.seats[state.seat].kind !== 'human' || !['aiming', 'flight', 'landed'].includes(state.phase)) return null;
  if (state.playoff) return { id: 'D25', whole: false };
  if (state.format.mode === 'challenge') return { id: (state.mode as ChallengeState).target, whole: false };
  if (state.format.mode !== 'clock') return null;
  const next = CLOCK_NUMBERS[(state.mode as ClockState).done[state.seat]] as number | undefined;
  return next === undefined ? null : { id: `S${next}`, whole: true };
};

export { dartsLeft, restOf } from '../../game/flow/rest';

export const tallyOf = (state: MatchState): TallyCell[] | null => {
  if (state.format.mode !== 'cricket' && state.format.mode !== 'cutthroat') return null;
  const { marks } = state.mode as CricketState;
  return CRICKET_NUMBERS.map((n, i) => ({ number: numberName(n), marks: marks.map((row) => row[i]), dead: marks.every((row) => row[i] >= CLOSED) }));
};

/** Kleine Zeile unter der großen Zahl. `null` überlässt sie dem Schnitt. */
export const sideNote = (state: MatchState, seat: number): string | null => {
  switch (state.format.mode) {
    case 'clock':
      return strings.hud.progress((state.mode as ClockState).done[seat], CLOCK_NUMBERS.length);
    case 'finish':
      return strings.hud.solved((state.mode as FinishState).solved);
    case 'cricket':
      return strings.hud.closed((state.mode as CricketState).marks[seat].filter((count) => count >= CLOSED).length, CRICKET_NUMBERS.length);
    default:
      return arcadeNote(state, seat);
  }
};

export const sideScore = (state: MatchState, seat: number): string | null => {
  switch (state.format.mode) {
    case 'clock':
      return clockNext(state, seat) || strings.hud.finished;
    case 'finish':
      return String((state.mode as FinishState).visit.rest);
    case 'cricket':
      return String((state.mode as CricketState).points[seat]);
    case 'countup':
      return String((state.mode as CountUpState).points[seat]);
    default:
      return arcadeScore(state, seat);
  }
};

export const modeInfo = (state: MatchState): string | null => {
  if (state.playoff) return strings.hud.playoffInfo;
  if (state.format.mode === 'finish') return strings.hud.round((state.mode as FinishState).round + 1, FINISH_COUNT);
  if (state.format.mode !== 'countup') return arcadeInfo(state);
  const { rounds } = state.mode as CountUpState;
  return strings.hud.rounds(roundOf(rounds, state.seat), rounds.total);
};

/** Die laufende Runde von allen, sofern der Modus so zählt. */
export const modeRound = (state: MatchState): { at: number; of: number } | null => {
  if (state.playoff) return null;
  if (state.format.mode === 'finish') return { at: (state.mode as FinishState).round + 1, of: FINISH_COUNT };
  const rounds = (state.mode as Partial<Pick<CountUpState, 'rounds'>> | null)?.rounds;
  return typeof rounds === 'object' && rounds !== null && 'total' in rounds ? { at: roundOf(rounds, state.seat), of: rounds.total } : null;
};

/** Was ein einzelner Dart in diesem Modus gebracht hat. `before` ist der Stand vor dem Wurf. */
export const dartText = (state: MatchState, seat: number, dart: ScoredDart, hit: boolean, before: MatchState | null): string | null => {
  const field = fieldById(dart.fieldId);
  const { mode } = state.format;
  if (mode === 'x01') {
    const { only } = state.mode as X01State;
    if (only) return dart.isDouble ? null : strings.msg.noCount(fieldName(field));
    if (isShut(state.mode as X01State, seat)) return strings.msg.shut(fieldName(field));
    return hit ? strings.msg.opened(fieldName(field), dart.points) : null;
  }
  if (mode === 'challenge') return hit ? strings.msg.targetHit : fieldName(field);
  if (mode === 'clock') {
    const next = clockNext(state, seat);
    return hit && next ? strings.msg.clockHit(numberName(field.segment ?? 0), next) : fieldName(field);
  }
  if (mode !== 'cricket') return arcadeDart({ state, seat, dart, hit, before });
  if (!hit) return strings.msg.noCount(fieldName(field));
  const { marks, points } = state.mode as CricketState;
  const i = CRICKET_NUMBERS.indexOf(field.segment ?? 0);
  const gained = before?.format.mode === 'cricket' ? points[seat] - (before.mode as CricketState).points[seat] : 0;
  if (gained > 0) return strings.msg.cricketPoints(fieldName(field), gained);
  const name = numberName(CRICKET_NUMBERS[i]);
  return marks[seat][i] >= CLOSED ? strings.msg.cricketClosed(name) : strings.msg.cricketMarks(name, marks[seat][i]);
};

/** Verlaufszeile einer Aufnahme: erst was geworfen wurde, dann der neue Stand. */
export const visitLine = (state: MatchState, seat: number, score: number, bust: boolean, fields: readonly string[]): { score: string; rest: string } => {
  const { mode } = state.format;
  if (!countsPoints(mode) && mode !== 'finish') return { score: fields.join(' '), rest: sideScore(state, seat) ?? '' };
  return { score: bust ? '×' : String(score), rest: mode === 'x01' ? String((state.mode as X01State).rests[seat]) : '' };
};

/** Ab hier wird eine Aufnahme auf der Tafel hervorgehoben. */
const STRONG_VISIT = 100;

export const isStrongVisit = (mode: ModeId, score: number, bust: boolean): boolean => countsPoints(mode) && !bust && score >= STRONG_VISIT;

/** Zeilen der Ergebniskarte, die nur dieser Modus hat: Bezeichnung und ein Wert je Platz. */
export const resultRows = (state: MatchState): string[][] => {
  const each = (label: string, read: (seat: number) => string): string[] => [label, ...state.seats.map((_, i) => read(i))];
  const { rows } = strings.card;
  const { playoff } = state;
  if (playoff) {
    const mm = playoff.mm;
    const far = (value: number | null | undefined): string => (typeof value !== 'number' ? '–' : value < 900 ? String(Math.round(value)) : '×');
    return [...resultRows({ ...state, playoff: undefined }), each(rows.playoff, (i) => far(mm[playoff.seats.indexOf(i)]))];
  }
  switch (state.format.mode) {
    case 'clock':
      return [each(rows.numbers, (i) => strings.hud.progress((state.mode as ClockState).done[i], CLOCK_NUMBERS.length))];
    case 'cricket':
      return [
        each(rows.points, (i) => String((state.mode as CricketState).points[i])),
        each(rows.closed, (i) => strings.hud.progress((state.mode as CricketState).marks[i].filter((count) => count >= CLOSED).length, CRICKET_NUMBERS.length))
      ];
    case 'countup':
      return [each(rows.points, (i) => String((state.mode as CountUpState).points[i]))];
    case 'finish':
      return [each(rows.solved, () => strings.hud.progress((state.mode as FinishState).solved, FINISH_COUNT))];
    default:
      return arcadeRows(state) ?? [];
  }
};
