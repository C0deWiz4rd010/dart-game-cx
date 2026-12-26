import type { BoardId } from '../rules/board';
import type { DartVerdict, OutRule, ScoredDart } from '../rules/x01';

export type ModeId = 'x01' | 'practice' | 'clock' | 'finish' | 'challenge' | 'cricket' | 'countup';

export interface MatchFormat {
  mode: ModeId;
  /** Nur bei x01. */
  start?: 170 | 301 | 501 | 701;
  out?: OutRule;
  in?: 'double';
  legsToWin: number;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardId;
}

/** `progress`, `hit` und `miss` sind für Modi ohne Überwerfen. */
export type ModeVerdict = DartVerdict | { kind: 'progress' } | { kind: 'hit' } | { kind: 'miss' };

export interface ApplyResult<S> {
  state: S;
  verdict: ModeVerdict;
  /** Beendet die Aufnahme vorzeitig. Nach drei Darts endet sie in jedem Modus. */
  visitOver: boolean;
  /** Platz, der gerade einen Abschnitt gewonnen hat, bei x01 ein Leg. */
  unitWonBy: number | null;
  sessionOver: boolean;
  /** Der Dart hätte das Leg beenden können. Grundlage der Finish-Quote. */
  couldFinish?: boolean;
  /** Gewertete Punkte, falls der Modus andere zählt als das Feld. */
  points?: number;
  /** Gleichstand am Ende: Diese Plätze werfen je einen Dart aufs Bull. Nur mit `sessionOver` und ohne Sieger. */
  tied?: number[];
  /** Die Zeit aus `timeLimitMs` beginnt von vorn. */
  restartClock?: boolean;
}

/**
 * Regeln eines Modus. Der Ablauf kennt nur diese Schnittstelle.
 * Der Zustand muss sich ohne Verlust als JSON speichern lassen und wird nie verändert, nur ersetzt.
 */
export interface ModeEngine<S = unknown> {
  readonly id: ModeId;
  /** Läuft zu Beginn jedes Abschnitts, der Startwert ist jedes Mal ein anderer. */
  init(format: MatchFormat, seats: number, seed: number): S;
  beginVisit(state: S, seat: number): S;
  applyDart(state: S, seat: number, dart: ScoredDart): ApplyResult<S>;
  /** Zeit zum Zielen in ms, `null` ohne Grenze. */
  timeLimitMs?(state: S): number | null;
  onTimeout?(state: S): ApplyResult<S>;
  /** Wer vorn liegt, falls ein Abschnitt nur unter Bots kein Ende findet. */
  leader?(state: S): number;
  /** Ergebnis eines Platzes, mehr ist besser. Grundlage des Bestwerts. */
  score?(state: S, seat: number): number;
}
