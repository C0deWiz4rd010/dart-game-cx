import { ARCADE_RIVALS, EVERYONE } from '../ai/roster';
import type { BoardId } from '../rules/board';
import type { OutRule } from '../rules/x01';

/** Mitspieler am Automaten. */
export interface Crew {
  kind: 'solo' | 'rivals' | 'people';
  rivals: string[];
  /** Menschen am Gerät, 2 bis 4. */
  people: number;
}

export const MAX_RIVALS = 3;

export interface ArcadeChoice {
  start: 301 | 501 | 701;
  out: OutRule;
  doubleIn: boolean;
  legs: number;
  crew: Crew;
}

/** Was man im freien Spiel zuletzt gewählt hat. */
export interface SetupChoice {
  /** `solo`, `guest` oder die Kennung eines Gegners. */
  opponent: string;
  start: 170 | 301 | 501;
  out: OutRule;
  legs: number;
  strength: number;
  /** Gleiche Bedingungen allein oder gegen Gegner und unter Menschen. Ohne eigene Wahl gelten sie nur unter Menschen. */
  fair: { solo: boolean; people: boolean };
  /** Scheibe in der Modusauswahl. */
  board: BoardId;
  arcade: ArcadeChoice;
}

/** Jedes Mal neu, denn die Bildschirme ändern sie. */
export const defaultChoice = (): SetupChoice => ({
  opponent: 'kalle', start: 301, out: 'single', legs: 1, strength: 0, fair: { solo: false, people: true }, board: 'steel',
  arcade: { start: 501, out: 'single', doubleIn: false, legs: 1, crew: { kind: 'rivals', rivals: ['kalle'], people: 2 } }
});

const OUTS = ['single', 'double', 'master'] as const;
const PEOPLE = EVERYONE.map(({ id }) => id);

/** Prüft jedes Feld für sich. Was nicht passt, fällt auf den Standard zurück. */
export const parseChoice = (value: unknown): SetupChoice => {
  const record = (raw: unknown): Record<string, unknown> => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {});
  const base = defaultChoice();
  const raw = record(value);
  const arcade = record(raw.arcade);
  const crew = record(arcade.crew);
  const fair = record(raw.fair);
  const oneOf = <T>(entry: unknown, list: readonly T[], or: T): T => (list.includes(entry as T) ? (entry as T) : or);
  const whole = (entry: unknown, min: number, max: number, or: number): number => (typeof entry === 'number' && Number.isInteger(entry) && entry >= min && entry <= max ? entry : or);
  const rivals = (Array.isArray(crew.rivals) ? crew.rivals : []).filter((id, i, all): id is string => PEOPLE.includes(id) && all.indexOf(id) === i).slice(0, MAX_RIVALS);
  return {
    opponent: oneOf(raw.opponent, ['solo', 'guest', ...EVERYONE.filter((entry) => !ARCADE_RIVALS.includes(entry)).map(({ id }) => id)], base.opponent),
    start: oneOf(raw.start, [170, 301, 501] as const, base.start),
    out: oneOf(raw.out, OUTS, base.out),
    legs: whole(raw.legs, 1, 9, base.legs),
    strength: whole(raw.strength, -30, 30, base.strength),
    fair: { solo: oneOf(fair.solo, [true, false], base.fair.solo), people: oneOf(fair.people, [true, false], base.fair.people) },
    board: oneOf(raw.board, ['steel', 'soft'] as const, base.board),
    arcade: {
      start: oneOf(arcade.start, [301, 501, 701] as const, base.arcade.start),
      out: oneOf(arcade.out, OUTS, base.arcade.out),
      doubleIn: arcade.doubleIn === true,
      legs: whole(arcade.legs, 1, 9, base.arcade.legs),
      crew: { kind: oneOf(crew.kind, ['solo', 'rivals', 'people'] as const, base.arcade.crew.kind), rivals: rivals.length > 0 ? rivals : base.arcade.crew.rivals, people: whole(crew.people, 2, 4, base.arcade.crew.people) }
    }
  };
};
