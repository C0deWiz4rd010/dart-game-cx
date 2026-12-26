import { RIVALS, rivalById } from '../../game/ai/roster';
import { botSeat, humanSeat, x01Format } from '../../game/flow/matchSetup';
import type { SeatConfig } from '../../game/flow/matchFlow';
import type { MatchFormat } from '../../game/flow/modeEngine';
import type { BoardId } from '../../game/rules/board';
import type { OutRule } from '../../game/rules/x01';
import { GUEST_IDS, type ProfileId, type SaveV2 } from '../../game/save/schema';

/** Mitspieler am Automaten. */
export interface Crew {
  kind: 'solo' | 'rivals' | 'people';
  rivals: string[];
  /** Menschen am Gerät, 2 bis 4. */
  people: number;
}

export const MAX_RIVALS = 3;

/** `duel` braucht mindestens zwei, `team` spielt nur mit Menschen. */
export type CrewNeed = 'duel' | 'team' | undefined;

/** Die gewählte Runde, soweit der Modus sie zulässt. Die Auswahl selbst bleibt für den nächsten Modus erhalten. */
export const crewFor = (crew: Crew, need: CrewNeed): Crew => {
  if (need === 'duel' && crew.kind === 'solo') return { ...crew, kind: 'rivals' };
  if (need === 'team' && crew.kind === 'rivals') return { ...crew, kind: 'solo' };
  return crew;
};

export interface ArcadeChoice {
  start: 301 | 501 | 701;
  out: OutRule;
  doubleIn: boolean;
  legs: number;
  crew: Crew;
}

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

export type SetupNames = Record<ProfileId, string>;

export interface MatchRequest {
  format: MatchFormat;
  seats: SeatConfig[];
}

/** Jedes Mal neu, denn die Bildschirme ändern sie. */
export const defaultChoice = (): SetupChoice => ({
  opponent: 'kalle', start: 301, out: 'single', legs: 1, strength: 0, fair: { solo: false, people: true }, board: 'steel',
  arcade: { start: 501, out: 'single', doubleIn: false, legs: 1, crew: { kind: 'rivals', rivals: ['kalle'], people: 2 } }
});

export const namesOf = (save: Record<ProfileId, Pick<SaveV2['owner'], 'name'>>): SetupNames => ({
  owner: save.owner.name, guest: save.guest.name, guest2: save.guest2.name, guest3: save.guest3.name
});

export const seatsOf = (choice: Pick<SetupChoice, 'opponent' | 'strength'>, names: SetupNames): SeatConfig[] => {
  const owner = humanSeat(names.owner, 'owner');
  const rival = RIVALS.find((entry) => entry.id === choice.opponent);
  const other = rival ? [botSeat(rival.name, rival.id, choice.strength)] : choice.opponent === 'guest' ? [humanSeat(names.guest, 'guest')] : [];
  return [owner, ...other];
};

export const crewSeats = ({ kind, rivals, people }: Crew, strength: number, names: SetupNames): SeatConfig[] => [
  humanSeat(names.owner, 'owner'),
  ...(kind === 'rivals' ? rivals.map((id) => botSeat(rivalById(id).name, id, strength)) : []),
  ...(kind === 'people' ? GUEST_IDS.slice(0, people - 1).map((id) => humanSeat(names[id], id)) : [])
];

export const arcadeFormat = ({ start, out, doubleIn, legs }: ArcadeChoice): MatchFormat => ({
  ...x01Format(start, out, legs), board: 'soft', ...(doubleIn && { in: 'double' as const })
});

/** Unter Menschen gelten von sich aus gleiche Bedingungen, gegen Gegner zählt der eigene Ausbau. */
export const isFair = ({ fair }: Pick<SetupChoice, 'fair'>, people: number): boolean => (people > 1 ? fair.people : fair.solo);

export const fairly = ({ format, seats }: MatchRequest, choice: Pick<SetupChoice, 'fair'>): MatchRequest => ({
  format: isFair(choice, seats.filter(({ kind }) => kind === 'human').length) ? { ...format, fair: true } : format, seats
});

export const requestOf = (choice: SetupChoice, names: SetupNames): MatchRequest => fairly({ format: x01Format(choice.start, choice.out, choice.legs), seats: seatsOf(choice, names) }, choice);
