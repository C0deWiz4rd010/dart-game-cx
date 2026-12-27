import { ARCADE_RIVALS, EVERYONE, rivalById } from '../../game/ai/roster';
import { botSeat, humanSeat, x01Format } from '../../game/flow/matchSetup';
import type { SeatConfig } from '../../game/flow/matchFlow';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { GUEST_IDS, type ProfileId, type SaveV2 } from '../../game/save/schema';
import { MAX_RIVALS, type ArcadeChoice, type Crew, type SetupChoice } from '../../game/save/setupChoice';

export { MAX_RIVALS, defaultChoice, type ArcadeChoice, type Crew, type SetupChoice } from '../../game/save/setupChoice';

/** `duel` braucht mindestens zwei, `team` spielt nur mit Menschen. */
export type CrewNeed = 'duel' | 'team' | undefined;

/** Die gewählte Runde, soweit der Modus sie zulässt. Die Auswahl selbst bleibt für den nächsten Modus erhalten. */
export const crewFor = (crew: Crew, need: CrewNeed): Crew => {
  if (need === 'duel' && crew.kind === 'solo') return { ...crew, kind: 'rivals' };
  if (need === 'team' && crew.kind === 'rivals') return { ...crew, kind: 'solo' };
  return crew;
};

export type CrewSize = 1 | 2 | 3 | 4;

/** Wie viele am Gerät stehen, man selbst zählt mit. */
export const crewSize = ({ kind, rivals, people }: Crew): CrewSize => (kind === 'solo' ? 1 : kind === 'people' ? people : Math.min(rivals.length, MAX_RIVALS) + 1) as CrewSize;

/** Dieselbe Runde in anderer Größe. Fehlende Gegner kommen aus `known`, gewählte bleiben. */
export const resizeCrew = (crew: Crew, size: CrewSize, known: readonly string[]): Crew => {
  if (size === 1) return { ...crew, kind: 'solo' };
  const rivals = [...crew.rivals, ...known.filter((id) => !crew.rivals.includes(id))].slice(0, size - 1);
  return { kind: crew.kind === 'solo' ? 'rivals' : crew.kind, rivals, people: size };
};

export type SetupNames = Record<ProfileId, string>;

export interface MatchRequest {
  format: MatchFormat;
  seats: SeatConfig[];
}

export const namesOf = (save: Record<ProfileId, Pick<SaveV2['owner'], 'name'>>): SetupNames => ({
  owner: save.owner.name, guest: save.guest.name, guest2: save.guest2.name, guest3: save.guest3.name
});

export const seatsOf = (choice: Pick<SetupChoice, 'opponent' | 'strength'>, names: SetupNames): SeatConfig[] => {
  const owner = humanSeat(names.owner, 'owner');
  const rival = EVERYONE.find((entry) => entry.id === choice.opponent && !ARCADE_RIVALS.includes(entry));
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
