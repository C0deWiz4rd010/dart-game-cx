import type { HouseId } from '../career/house';
import type { FigureId } from '../characters/figures';
import type { BoardId, Field } from '../rules/board';
import type { SkillId } from '../rpg/state';
import type { SettledThrow } from '../throw/settleLanding';
import type { DartVerdict, OutRule, ScoredDart } from '../rules/x01';

/** Modi, die es nur am Automaten gibt. */
import type { RoundId } from './pressure';

/** Spiele, die nur die NACHTSCHICHT kann. */
export type NightModeId = 'echo' | 'fuse' | 'bite' | 'spin';

export type ArcadeModeId =
  | 'cutthroat' | 'shanghai' | 'split' | 'killer' | 'highscore'
  | 'runner' | 'memory' | 'territory' | 'tictac'
  | 'bomb' | 'jackpot' | 'lucky' | 'ladder'
  | 'boss'
  | NightModeId;

export type ModeId = 'x01' | 'practice' | 'clock' | 'finish' | 'challenge' | 'cricket' | 'countup' | 'drill' | ArcadeModeId;

/** Farbe einer Lampe: die eines Platzes, Rot für Gefahr, Grün für etwas Gutes oder Violett, um Flächen zu trennen. */
export type Tint = number | 'danger' | 'good' | 'zone';

/** Was die Lampen am Automaten zeigen. Nummern wie in `rules/lamps.ts`. */
export interface ModeLights {
  /** Pulsieren in Gold: Da soll der nächste Dart hin. */
  targets: readonly number[];
  painted: ReadonlyMap<number, Tint>;
  /** Alle übrigen Felder bleiben schwarz. */
  dark?: boolean;
}

export interface MatchFormat {
  mode: ModeId;
  /** Nur bei x01. */
  start?: 170 | 301 | 501 | 701;
  out?: OutRule;
  in?: 'double';
  legsToWin: number;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardId;
  /** Stufe des DART-O-MAT, nur im Modus `boss`. */
  stage?: 1 | 2 | 3;
  /** Nur beim freien Werfen: So viele Darts, dann zeigt die Karte das Trefferbild. */
  darts?: number;
  /** Welche Übung, nur im Modus `drill`. */
  drill?: SkillId;
  /** Gleiche Bedingungen: ohne Training, Schliff, Teile und Talente. */
  fair?: true;
  /** Talente des Spielers. Sie geben Zeit oder eine zweite Chance, keine Punkte. */
  perks?: { time?: true; glow?: true; second?: true };
  /** Druck des Orts und der Runde. Fehlt, wo es um nichts geht oder der Spieler ihn abgeschaltet hat. */
  pressure?: { stage: number; round?: RoundId; corner?: FigureId; /** Hausregel: Dieser Platz spürt ihn doppelt. */ twice?: number };
  /** In der Hafenkneipe wiegt sich der Boden, siehe `swell.ts`. */
  swell?: true;
  /** Im Festzelt redet das Publikum mit, siehe `tent.ts`. */
  tent?: true;
  /** Nur in der Geschichte: Alles außer Doppeln ist nichts wert. */
  only?: 'double';
  /** Vorsprung: Rest je Platz zu Beginn, statt `start` für alle. */
  rests?: readonly number[];
  /** Der Spieler wirft mit diesem geliehenen Set statt mit seinem eigenen. */
  borrowed?: string;
  /** Nur Kerzenlicht. */
  dim?: true;
  /** Freiwillige Erschwernis für diesen Platz, siehe `career/house.ts`. */
  house?: { rules: readonly HouseId[]; seat: number };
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
  /** Was die ganze Aufnahme gutschreibt, falls es nicht die Summe der Darts ist. */
  visitPoints?: number;
  /** Die Runden sind um, ohne dass jemand das Ziel erreicht hat. Das ist kein Bestwert. */
  unfinished?: true;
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
  /** `settled` kennt auch Ort, Loslassen und Schwanken. */
  applyDart(state: S, seat: number, dart: ScoredDart, settled: SettledThrow): ApplyResult<S>;
  /** Zeit zum Zielen in ms, `null` ohne Grenze. */
  timeLimitMs?(state: S): number | null;
  onTimeout?(state: S): ApplyResult<S>;
  /** Wer vorn liegt, falls ein Abschnitt nur unter Bots kein Ende findet. */
  leader?(state: S): number;
  /** Ergebnis eines Platzes, mehr ist besser. Grundlage des Bestwerts. */
  score?(state: S, seat: number): number;
  /** Zeit, in der ein Mensch zielt oder sein Dart fliegt. Ohne Änderung kommt derselbe Stand zurück. */
  tick?(state: S, dtMs: number): S;
  lights?(state: S, seat: number): ModeLights;
  /** Wie viel ein Treffer jetzt wert ist, in frei gewählten Einheiten. Danach zielt die KI. */
  worth?(state: S, seat: number, field: Field): number;
  /** Der Platz hört freiwillig auf und behält, was er hat. `null`, solange es nichts zu sichern gibt. */
  bank?(state: S, seat: number): ApplyResult<S> | null;
  /** Ausgeschieden, die Reihe geht an ihm vorbei. */
  isOut?(state: S, seat: number): boolean;
}
